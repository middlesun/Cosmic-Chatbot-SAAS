import React, { useEffect, useState, useCallback } from 'react';
import {
  Search,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Lock,
  Unlock,
  Play,
  RefreshCw,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  Bookmark,
  X,
} from 'lucide-react';
import CustomSelect from '../../app/CustomSelect';

interface KnowledgeReviewAndVideosProps {
  getAccessToken: () => Promise<string | null>;
  defaultMode?: 'review' | 'registry';
}

export const KnowledgeReviewAndVideos: React.FC<KnowledgeReviewAndVideosProps> = ({
  getAccessToken,
  defaultMode = 'review',
}) => {
  const [mode, setMode] = useState<'review' | 'registry'>(defaultMode);
  const [videos, setVideos] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(25);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [pubStatusFilter, setPubStatusFilter] = useState(defaultMode === 'review' ? 'needs_review' : '');
  const [isShortFilter, setIsShortFilter] = useState('false');
  const [sources, setSources] = useState<any[]>([]);
  const [libraries, setLibraries] = useState<any[]>([]);
  const [selectedSourceId, setSelectedSourceId] = useState('');
  const [selectedLibraryId, setSelectedLibraryId] = useState('');

  // Selection for bulk actions
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkActionType, setBulkActionType] = useState('');
  const [bulkLibrarySlug, setBulkLibrarySlug] = useState('');
  const [bulkLanguage, setBulkLanguage] = useState('');

  // Quick edit modal / drawer
  const [activeVideo, setActiveVideo] = useState<any | null>(null);
  const [showPlayerModal, setShowPlayerModal] = useState(false);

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
      if (selectedSourceId) params.set('sourceId', selectedSourceId);
      if (selectedLibraryId) params.set('libraryId', selectedLibraryId);
      if (isShortFilter !== 'all') params.set('isShort', isShortFilter);

      const [vidRes, srcRes, libRes] = await Promise.all([
        fetch(`/api/admin/knowledge/videos?${params.toString()}`, { headers }),
        fetch('/api/admin/knowledge/sources', { headers }),
        fetch('/api/admin/knowledge/libraries', { headers }),
      ]);

      const [vidData, srcData, libData] = await Promise.all([
        vidRes.ok ? vidRes.json() : { videos: [], total: 0 },
        srcRes.ok ? srcRes.json() : { sources: [] },
        libRes.ok ? libRes.json() : { libraries: [] },
      ]);

      setVideos(vidData.videos || []);
      setTotal(vidData.total || 0);
      setSources(srcData.sources || []);
      setLibraries(libData.libraries || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [getAccessToken, page, limit, searchQuery, pubStatusFilter, selectedSourceId, selectedLibraryId, isShortFilter]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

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
          language: bulkLanguage || undefined,
        }),
      });
      if (res.ok) {
        setSelectedIds([]);
        setBulkActionType('');
        await loadData();
      }
    } catch {
      // ignore
    }
  };

  const handleSaveVideoChanges = async (updatedFields: any) => {
    if (!activeVideo) return;
    try {
      const token = await getAccessToken();
      const res = await fetch(`/api/admin/knowledge/videos/${activeVideo.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(updatedFields),
      });
      if (res.ok) {
        setActiveVideo(null);
        await loadData();
      }
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6">
      {/* Mode Toggle & Filters Bar */}
      <div className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/15 p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2 bg-[#F1ECE3] p-1.5 rounded-2xl">
            <button
              onClick={() => { setMode('review'); setPubStatusFilter('needs_review'); setPage(1); }}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
                mode === 'review' ? 'bg-[#3D3830] text-[#FAF7F2] shadow-sm' : 'text-[#5C5449] hover:text-[#3D3830]'
              }`}
            >
              Review Queue
            </button>
            <button
              onClick={() => { setMode('registry'); setPubStatusFilter(''); setPage(1); }}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
                mode === 'registry' ? 'bg-[#3D3830] text-[#FAF7F2] shadow-sm' : 'text-[#5C5449] hover:text-[#3D3830]'
              }`}
            >
              All Video Registry
            </button>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-72">
              <Search className="absolute left-3.5 top-3 h-4 w-4 text-[#8B8275]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search titles or video IDs..."
                className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] pl-10 pr-4 py-2 text-xs text-[#3D3830] focus:outline-none focus:ring-2 focus:ring-[#B8965A]/40"
              />
            </div>
            <button
              onClick={() => void loadData()}
              className="p-2 rounded-xl bg-[#F1ECE3] hover:bg-[#EAE3D7] text-[#3D3830] transition-colors"
              title="Refresh"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2 border-t border-[#3D3830]/10">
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
            <label className="block text-[11px] font-semibold text-[#8B8275] mb-1">Library Assignment</label>
            <CustomSelect
              value={selectedLibraryId}
              onChange={(v) => { setSelectedLibraryId(v); setPage(1); }}
              options={[
                { value: '', label: 'All Libraries' },
                ...libraries.map((l) => ({ value: l.id, label: l.title })),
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
      </div>

      {/* Floating Bulk Action Toolbar */}
      {selectedIds.length > 0 && (
        <div className="sticky top-4 z-20 rounded-2xl bg-[#3D3830] text-[#FAF7F2] p-4 shadow-xl flex flex-wrap items-center justify-between gap-4 animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center gap-2 text-xs font-bold">
            <span className="px-2 py-0.5 rounded-lg bg-[#B8965A] text-[#1F2229]">{selectedIds.length}</span>
            <span>Videos Selected</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <CustomSelect
              value={bulkActionType}
              onChange={setBulkActionType}
              placeholder="Select Bulk Action"
              triggerClassName="bg-[#4A453D] text-white border-white/20 text-xs py-1.5"
              options={[
                { value: 'approve', label: 'Approve Selected' },
                { value: 'exclude', label: 'Exclude Selected' },
                { value: 'mark_needs_review', label: 'Mark Needs Review' },
                { value: 'assign_library', label: 'Assign to Library...' },
                { value: 'set_language', label: 'Set Language...' },
              ]}
            />

            {bulkActionType === 'assign_library' && (
              <CustomSelect
                value={bulkLibrarySlug}
                onChange={setBulkLibrarySlug}
                placeholder="Choose Library"
                triggerClassName="bg-[#4A453D] text-white border-white/20 text-xs py-1.5"
                options={libraries.map((l) => ({ value: l.slug, label: l.title }))}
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

      {/* Videos List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between px-2 text-xs text-[#8B8275]">
          <div>Showing page {page} of {Math.max(1, Math.ceil(total / limit))} ({total} total videos)</div>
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

        {loading ? (
          <div className="py-20 text-center text-[#8B8275]">Loading video registry...</div>
        ) : videos.length === 0 ? (
          <div className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/15 py-20 text-center text-[#8B8275]">
            No videos matched the current filters.
          </div>
        ) : (
          <div className="space-y-3">
            {videos.map((v) => {
              const isSelected = selectedIds.includes(v.id);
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
                        onClick={() => { setActiveVideo(v); setShowPlayerModal(true); }}
                        className="absolute inset-0 bg-black/30 hover:bg-black/50 flex items-center justify-center text-white transition-colors"
                      >
                        <Play className="h-6 w-6 fill-white" />
                      </button>
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                          v.publication_status === 'approved'
                            ? 'bg-[#2D6A4F]/10 text-[#2D6A4F]'
                            : v.publication_status === 'needs_review'
                            ? 'bg-[#B8965A]/15 text-[#8B6528]'
                            : 'bg-[#8B8275]/15 text-[#5C5449]'
                        }`}>
                          {v.publication_status}
                        </span>

                        {v.editorial_manual_lock && (
                          <span className="flex items-center gap-1 text-[10px] text-[#2D6A4F] font-bold bg-[#2D6A4F]/10 px-2 py-0.5 rounded-md">
                            <Lock className="h-3 w-3" /> Locked
                          </span>
                        )}

                        <span className="text-[11px] text-[#8B8275] font-mono">{v.youtube_video_id}</span>
                      </div>

                      <h4 className="text-sm font-bold text-[#3D3830] line-clamp-1">{v.title}</h4>
                      <p className="text-xs text-[#5C5449] line-clamp-1">{v.channel_title || 'Unknown Channel'}</p>

                      {/* Linked Libraries Chips */}
                      <div className="flex items-center gap-1.5 flex-wrap pt-1">
                        {v.libraries?.map((l: any, idx: number) => (
                          <span
                            key={idx}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#F1ECE3] text-[#3D3830] text-[10px] font-medium"
                          >
                            <Bookmark className="h-3 w-3 text-[#B8965A]" />
                            {l.library?.title || l.library?.slug}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                    <button
                      type="button"
                      onClick={() => { setActiveVideo(v); setShowPlayerModal(true); }}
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
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="p-2.5 rounded-xl bg-[#FDFBF7] border border-[#3D3830]/15 text-[#3D3830] disabled:opacity-40 hover:bg-[#FAF7F2]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-xs font-semibold text-[#5C5449]">Page {page} of {Math.ceil(total / limit)}</span>
            <button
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
                onClick={() => { setShowPlayerModal(false); setActiveVideo(null); }}
                className="p-2 rounded-xl hover:bg-[#3D3830]/15 text-[#5C5449]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6 flex-1">
              {/* YouTube No-Cookie Embed Player (Loaded on demand, zero dangerouslySetInnerHTML) */}
              <div className="aspect-video w-full rounded-2xl bg-black overflow-hidden shadow-inner border border-[#3D3830]/20">
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${activeVideo.youtube_video_id}`}
                  title={activeVideo.title}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#5C5449] mb-1">Publication Status</label>
                    <CustomSelect
                      value={activeVideo.publication_status}
                      onChange={(v) => setActiveVideo({ ...activeVideo, publication_status: v })}
                      options={[
                        { value: 'approved', label: 'Approved' },
                        { value: 'needs_review', label: 'Needs Review' },
                        { value: 'excluded', label: 'Excluded' },
                        { value: 'unavailable', label: 'Unavailable' },
                      ]}
                    />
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

                  <label className="flex items-center gap-2.5 cursor-pointer pt-2">
                    <input
                      type="checkbox"
                      checked={Boolean(activeVideo.editorial_manual_lock)}
                      onChange={(e) => setActiveVideo({ ...activeVideo, editorial_manual_lock: e.target.checked })}
                      className="h-4 w-4 rounded border-[#3D3830]/30 text-[#4A453D]"
                    />
                    <span className="text-xs font-semibold text-[#3D3830]">Lock Editorial Decisions (Prevent Auto-Reclassify)</span>
                  </label>
                </div>

                <div className="space-y-4 bg-[#FAF7F2] p-4 rounded-2xl border border-[#3D3830]/10">
                  <h4 className="text-xs font-bold text-[#3D3830] uppercase tracking-wider">Linked Libraries</h4>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {activeVideo.libraries?.map((l: any, idx: number) => (
                      <div key={idx} className="flex items-center justify-between p-2.5 rounded-xl bg-[#FDFBF7] border border-[#3D3830]/10 text-xs">
                        <span className="font-medium text-[#3D3830]">{l.library?.title || l.library?.slug}</span>
                        <span className="text-[10px] text-[#8B8275] uppercase">{l.teaching_scope}</span>
                      </div>
                    ))}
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
                  onClick={() => void handleSaveVideoChanges({
                    publicationStatus: activeVideo.publication_status,
                    editorialNotes: activeVideo.editorial_notes,
                    editorialManualLock: activeVideo.editorial_manual_lock,
                  })}
                  className="px-6 py-2.5 rounded-xl bg-[#4A453D] hover:bg-[#38342E] text-[#FAF7F2] font-semibold text-xs shadow-md"
                >
                  Save Changes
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
