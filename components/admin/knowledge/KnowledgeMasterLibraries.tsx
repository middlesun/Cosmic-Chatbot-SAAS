import React, { useEffect, useState, useCallback } from 'react';
import {
  Search,
  Plus,
  Grid,
  List,
  ExternalLink,
  Video,
  Globe,
  Bookmark,
  CheckCircle2,
  X,
  ChevronRight,
} from 'lucide-react';
import CustomSelect from '../../app/CustomSelect';

interface KnowledgeMasterLibrariesProps {
  getAccessToken: () => Promise<string | null>;
}

export const KnowledgeMasterLibraries: React.FC<KnowledgeMasterLibrariesProps> = ({
  getAccessToken,
}) => {
  const [viewMode, setViewMode] = useState<'list' | 'coverage'>('list');
  const [libraries, setLibraries] = useState<any[]>([]);
  const [coverageData, setCoverageData] = useState<any | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [populatedOnly, setPopulatedOnly] = useState('all');
  const [loading, setLoading] = useState(true);

  // Library Detail Drawer
  const [activeLib, setActiveLib] = useState<any | null>(null);
  const [libVideos, setLibVideos] = useState<any[]>([]);
  const [showNewModal, setShowNewModal] = useState(false);

  // New Custom Library form state
  const [newSlug, setNewSlug] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newSubtitle, setNewSubtitle] = useState('');
  const [newCategory, setNewCategory] = useState('custom');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const token = await getAccessToken();
      const headers = { Authorization: `Bearer ${token}` };

      const params = new URLSearchParams({ populatedOnly });
      if (categoryFilter) params.set('category', categoryFilter);
      if (searchQuery) params.set('search', searchQuery);

      const [libRes, covRes] = await Promise.all([
        fetch(`/api/admin/knowledge/libraries?${params.toString()}`, { headers }),
        fetch('/api/admin/knowledge/libraries/coverage', { headers }),
      ]);

      const [libData, covData] = await Promise.all([
        libRes.ok ? libRes.json() : { libraries: [] },
        covRes.ok ? covRes.json() : null,
      ]);

      setLibraries(libData.libraries || []);
      setCoverageData(covData);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [getAccessToken, categoryFilter, populatedOnly, searchQuery]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleOpenLibrary = async (lib: any) => {
    setActiveLib(lib);
    try {
      const token = await getAccessToken();
      const res = await fetch(`/api/admin/knowledge/libraries/${lib.id || lib.slug}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) {
        setLibVideos(data.videos || []);
      }
    } catch {
      setLibVideos([]);
    }
  };

  const handleCreateCustomLibrary = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSlug || !newTitle) return;
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/knowledge/libraries', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          slug: newSlug,
          title: newTitle,
          subtitle: newSubtitle,
          category: newCategory,
          tradition: 'vedic',
          lifeAreas: ['identity', 'career'],
        }),
      });
      if (res.ok) {
        setShowNewModal(false);
        setNewSlug('');
        setNewTitle('');
        setNewSubtitle('');
        await loadData();
      }
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/15 p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2 bg-[#F1ECE3] p-1.5 rounded-2xl">
            <button
              onClick={() => setViewMode('list')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-2 ${
                viewMode === 'list' ? 'bg-[#3D3830] text-[#FAF7F2] shadow-sm' : 'text-[#5C5449] hover:text-[#3D3830]'
              }`}
            >
              <List className="h-3.5 w-3.5" /> Library Directory
            </button>
            <button
              onClick={() => setViewMode('coverage')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-2 ${
                viewMode === 'coverage' ? 'bg-[#3D3830] text-[#FAF7F2] shadow-sm' : 'text-[#5C5449] hover:text-[#3D3830]'
              }`}
            >
              <Grid className="h-3.5 w-3.5" /> Coverage Matrix
            </button>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowNewModal(true)}
              className="px-5 py-2.5 rounded-xl bg-[#4A453D] hover:bg-[#38342E] text-[#FAF7F2] font-semibold text-xs shadow-md transition-all flex items-center gap-2"
            >
              <Plus className="h-4 w-4" /> New Custom Library
            </button>
          </div>
        </div>

        {viewMode === 'list' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#3D3830]/10">
            <div>
              <label className="block text-[11px] font-semibold text-[#8B8275] mb-1">Search Libraries</label>
              <div className="relative">
                <Search className="absolute left-3.5 top-3 h-3.5 w-3.5 text-[#8B8275]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search titles or slugs..."
                  className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] pl-9 pr-4 py-2 text-xs text-[#3D3830] focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#8B8275] mb-1">Category</label>
              <CustomSelect
                value={categoryFilter}
                onChange={setCategoryFilter}
                options={[
                  { value: '', label: 'All Categories' },
                  { value: 'planet_house', label: 'Planet × House' },
                  { value: 'planet_sign', label: 'Planet × Sign' },
                  { value: 'sign_house', label: 'Sign × House' },
                  { value: 'house_lordship', label: 'House Lordship' },
                  { value: 'nakshatra', label: 'Nakshatra' },
                  { value: 'yoga_dosha', label: 'Yoga & Dosha' },
                  { value: 'dasha_timing', label: 'Dasha Timing' },
                ]}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#8B8275] mb-1">Population Filter</label>
              <CustomSelect
                value={populatedOnly}
                onChange={setPopulatedOnly}
                options={[
                  { value: 'all', label: 'All Libraries' },
                  { value: 'populated', label: 'Populated Only (>0 Videos)' },
                  { value: 'empty', label: 'Empty Only (0 Videos)' },
                ]}
              />
            </div>
          </div>
        )}
      </div>

      {/* View Content */}
      {viewMode === 'list' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {loading ? (
            <div className="col-span-full py-20 text-center text-[#8B8275]">Loading libraries...</div>
          ) : libraries.length === 0 ? (
            <div className="col-span-full rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/15 py-20 text-center text-[#8B8275]">
              No libraries found.
            </div>
          ) : (
            libraries.map((l) => (
              <div
                key={l.id}
                onClick={() => handleOpenLibrary(l)}
                className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/15 p-5 shadow-sm hover:border-[#B8965A] transition-all cursor-pointer flex flex-col justify-between gap-4 group"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase bg-[#F1ECE3] text-[#5C5449]">
                      {l.category}
                    </span>
                    <span className="text-xs font-mono text-[#8B8275]">{l.slug}</span>
                  </div>

                  <h4 className="text-sm font-bold text-[#3D3830] group-hover:text-[#B8965A] transition-colors">
                    {l.title}
                  </h4>
                  <p className="text-xs text-[#5C5449] line-clamp-2">{l.subtitle}</p>
                </div>

                <div className="pt-3 border-t border-[#3D3830]/10 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[#2D6A4F]">{l.approved_videos_count || 0} approved</span>
                    {l.pending_videos_count > 0 && (
                      <span className="font-bold text-[#B8965A]">({l.pending_videos_count} pending)</span>
                    )}
                  </div>
                  <ChevronRight className="h-4 w-4 text-[#8B8275] group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        /* Coverage Matrix View */
        <div className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/15 p-6 shadow-sm space-y-6">
          <h3 className="text-base font-bold text-[#3D3830]">Astrological Coverage Matrix Summary</h3>
          <p className="text-xs text-[#5C5449]">
            Color-coded distribution of approved educational videos across planetary houses, signs, lordships, and nakshatras.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {coverageData?.matrixSummary &&
              Object.entries(coverageData.matrixSummary).map(([key, val]: [string, any]) => (
                <div key={key} className="p-5 rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/10 space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#8B8275]">{key}</div>
                  <div className="flex items-baseline justify-between">
                    <span className="text-2xl font-bold text-[#3D3830] font-mono">{val.counts?.approved || 0}</span>
                    <span className="text-xs text-[#2D6A4F] font-semibold">Approved Videos</span>
                  </div>
                  <div className="text-[11px] text-[#5C5449]">
                    Pending review: <strong className="text-[#B8965A]">{val.counts?.needs_review || 0}</strong>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Library Detail Drawer / Modal */}
      {activeLib && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#3D3830]/40 backdrop-blur-sm p-4">
          <div className="w-full max-w-3xl rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/15 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#3D3830]/10 bg-[#F1ECE3]/70">
              <div>
                <h3 className="text-base font-bold text-[#3D3830]">{activeLib.title}</h3>
                <p className="text-xs text-[#5C5449] font-mono">{activeLib.slug}</p>
              </div>
              <button
                onClick={() => setActiveLib(null)}
                className="p-2 rounded-xl hover:bg-[#3D3830]/15 text-[#5C5449]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6 flex-1">
              <div className="flex items-center gap-3">
                <a
                  href={`https://www.google.com/search?q=${encodeURIComponent(`${activeLib.title} vedic astrology`)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-4 py-2 rounded-xl bg-[#F1ECE3] hover:bg-[#EAE3D7] text-[#3D3830] text-xs font-semibold flex items-center gap-1.5"
                >
                  <Globe className="h-3.5 w-3.5" /> Research on Google
                </a>
                <a
                  href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`${activeLib.title} vedic astrology`)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-4 py-2 rounded-xl bg-[#F1ECE3] hover:bg-[#EAE3D7] text-[#3D3830] text-xs font-semibold flex items-center gap-1.5"
                >
                  <Video className="h-3.5 w-3.5" /> Search on YouTube
                </a>
              </div>

              <div>
                <h4 className="text-xs font-bold text-[#3D3830] uppercase tracking-wider mb-3">
                  Curated Videos ({libVideos.length})
                </h4>
                <div className="space-y-2">
                  {libVideos.map((lv: any, idx: number) => (
                    <div key={idx} className="p-3 rounded-xl bg-[#FAF7F2] border border-[#3D3830]/10 flex items-center justify-between gap-3 text-xs">
                      <div>
                        <div className="font-bold text-[#3D3830]">{lv.knowledge_videos?.title || lv.video_id}</div>
                        <div className="text-[10px] text-[#8B8275]">Rank: {lv.editorial_rank} | Scope: {lv.teaching_scope}</div>
                      </div>
                      {lv.is_recommended_start && (
                        <span className="px-2 py-0.5 rounded bg-[#2D6A4F]/15 text-[#2D6A4F] text-[10px] font-bold">
                          Recommended Start
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* New Custom Library Modal */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#3D3830]/40 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/15 shadow-2xl p-6 space-y-4">
            <h3 className="text-base font-bold text-[#3D3830]">Create Custom Library</h3>
            <form onSubmit={handleCreateCustomLibrary} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#5C5449] mb-1">Slug</label>
                <input
                  type="text"
                  value={newSlug}
                  onChange={(e) => setNewSlug(e.target.value)}
                  placeholder="custom-topic-slug"
                  className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2.5 text-xs text-[#3D3830]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5C5449] mb-1">Title</label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Custom Topic Title"
                  className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2.5 text-xs text-[#3D3830]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5C5449] mb-1">Subtitle</label>
                <input
                  type="text"
                  value={newSubtitle}
                  onChange={(e) => setNewSubtitle(e.target.value)}
                  placeholder="Brief description..."
                  className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2.5 text-xs text-[#3D3830]"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="px-4 py-2 rounded-xl bg-[#F1ECE3] text-[#3D3830] text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#4A453D] text-[#FAF7F2] text-xs font-semibold shadow-md"
                >
                  Create Library
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
export default KnowledgeMasterLibraries;
