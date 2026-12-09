import React, { useEffect, useState, useCallback } from 'react';
import {
  Search,
  Plus,
  Grid,
  List,
  Video,
  Globe,
  X,
  ChevronRight,
  ChevronLeft,
  ArrowUp,
  ArrowDown,
  Star,
  Save,
  CheckCircle2,
  AlertTriangle,
  Trash2,
  ExternalLink,
} from 'lucide-react';
import CustomSelect from '../../app/CustomSelect';
import {
  KNOWLEDGE_LIFE_AREAS,
  KNOWLEDGE_LIFE_AREA_LABELS,
  type KnowledgeLifeArea,
} from '../../../lib/knowledgeTypes';

interface KnowledgeMasterLibrariesProps {
  getAccessToken: () => Promise<string | null>;
}

const VEDIC_PLANETS = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'] as const;
const WESTERN_PLANETS = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'] as const;
const SIGNS = [
  'Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo',
  'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces',
] as const;
const HOUSE_ORDINALS = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th', '11th', '12th'] as const;
const NAKSHATRAS = [
  'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra',
  'Punarvasu', 'Pushya', 'Ashlesha', 'Magha', 'Purva Phalguni', 'Uttara Phalguni',
  'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha',
  'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha',
  'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati',
] as const;

type MatrixKey =
  | 'planet_house'
  | 'planet_sign'
  | 'sign_house'
  | 'house_lordship'
  | 'nakshatra'
  | 'dasha_timing'
  | 'western_placement';

function slugify(val: string): string {
  return val.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

function getCellColorClass(approved: number, pending: number): string {
  if (approved >= 3) return 'bg-[#2D6A4F]/15 border-[#2D6A4F]/35 text-[#2D6A4F]';
  if (approved >= 1 || pending >= 1) return 'bg-[#B8965A]/15 border-[#B8965A]/40 text-[#8B6528]';
  return 'bg-[#FAF7F2] border-[#3D3830]/10 text-[#8B8275] hover:border-[#3D3830]/30';
}

export const KnowledgeMasterLibraries: React.FC<KnowledgeMasterLibrariesProps> = ({
  getAccessToken,
}) => {
  const [viewMode, setViewMode] = useState<'list' | 'coverage'>('list');
  const [matrixTab, setMatrixTab] = useState<MatrixKey>('planet_house');
  const [libraries, setLibraries] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(36);
  const [coverageData, setCoverageData] = useState<any | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [traditionFilter, setTraditionFilter] = useState('');
  const [populatedOnly, setPopulatedOnly] = useState('all');
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Library Detail Drawer
  const [activeLib, setActiveLib] = useState<any | null>(null);
  const [libVideos, setLibVideos] = useState<any[]>([]);
  const [loadingDrawer, setLoadingDrawer] = useState(false);
  const [savingMeta, setSavingMeta] = useState(false);
  const [savingOrder, setSavingOrder] = useState(false);

  // Editable library fields inside drawer
  const [editTitle, setEditTitle] = useState('');
  const [editSubtitle, setEditSubtitle] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editLifeAreas, setEditLifeAreas] = useState<KnowledgeLifeArea[]>([]);
  const [editActive, setEditActive] = useState(true);

  // New Custom Library modal
  const [showNewModal, setShowNewModal] = useState(false);
  const [newSlug, setNewSlug] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newSubtitle, setNewSubtitle] = useState('');
  const [newCategory, setNewCategory] = useState('custom');
  const [newTradition, setNewTradition] = useState('vedic');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const token = await getAccessToken();
      const headers = { Authorization: `Bearer ${token}` };

      const params = new URLSearchParams({
        populatedOnly,
        page: String(page),
        limit: String(limit),
      });
      if (categoryFilter) params.set('category', categoryFilter);
      if (traditionFilter) params.set('tradition', traditionFilter);
      if (searchQuery) params.set('search', searchQuery);

      const [libRes, covRes] = await Promise.all([
        fetch(`/api/admin/knowledge/libraries?${params.toString()}`, { headers }),
        fetch('/api/admin/knowledge/libraries/coverage', { headers }),
      ]);

      const [libData, covData] = await Promise.all([
        libRes.ok ? libRes.json() : { libraries: [], total: 0 },
        covRes.ok ? covRes.json() : null,
      ]);

      setLibraries(libData.libraries || []);
      setTotal(libData.total ?? (libData.libraries || []).length);
      setCoverageData(covData);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [getAccessToken, categoryFilter, traditionFilter, populatedOnly, searchQuery, page, limit]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleOpenLibrary = async (libOrStub: { id?: string; slug: string; title?: string }) => {
    setBanner(null);
    setLoadingDrawer(true);
    setActiveLib(libOrStub);
    setEditTitle(libOrStub.title || libOrStub.slug);
    setEditSubtitle('');
    setEditNotes('');
    setEditLifeAreas([]);
    setEditActive(true);
    setLibVideos([]);
    try {
      const token = await getAccessToken();
      const res = await fetch(`/api/admin/knowledge/libraries/${encodeURIComponent(libOrStub.id || libOrStub.slug)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok && data.library) {
        setActiveLib(data.library);
        setEditTitle(data.library.title || '');
        setEditSubtitle(data.library.subtitle || '');
        setEditNotes(data.library.editorial_notes || '');
        setEditLifeAreas(Array.isArray(data.library.life_areas) ? data.library.life_areas : []);
        setEditActive(data.library.is_active !== false);
        setLibVideos(data.videos || []);
      } else {
        setBanner({ type: 'err', text: data.error || 'Library not found in database yet. Run Sync Master Taxonomy first.' });
      }
    } catch {
      setLibVideos([]);
    } finally {
      setLoadingDrawer(false);
    }
  };

  const handleSaveLibraryMetadata = async () => {
    if (!activeLib?.id) return;
    setSavingMeta(true);
    setBanner(null);
    try {
      const token = await getAccessToken();
      const res = await fetch(`/api/admin/knowledge/libraries/${activeLib.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: editTitle,
          subtitle: editSubtitle,
          editorialNotes: editNotes,
          lifeAreas: editLifeAreas,
          isActive: editActive,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save library');
      setActiveLib(data.library);
      setBanner({ type: 'ok', text: 'Library metadata updated.' });
      void loadData();
    } catch (err) {
      setBanner({ type: 'err', text: err instanceof Error ? err.message : 'Failed to save library' });
    } finally {
      setSavingMeta(false);
    }
  };

  const handleMoveVideo = (index: number, direction: -1 | 1) => {
    const nextIdx = index + direction;
    if (nextIdx < 0 || nextIdx >= libVideos.length) return;
    const copy = [...libVideos];
    const [moved] = copy.splice(index, 1);
    copy.splice(nextIdx, 0, moved);
    setLibVideos(
      copy.map((item, idx) => ({
        ...item,
        editorial_rank: (idx + 1) * 10,
      }))
    );
  };

  const handleSaveVideoOrder = async () => {
    if (!activeLib?.id) return;
    setSavingOrder(true);
    setBanner(null);
    try {
      const token = await getAccessToken();
      const res = await fetch(`/api/admin/knowledge/libraries/${activeLib.id}/order`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          items: libVideos.map((lv, idx) => ({
            videoId: lv.video_id,
            editorialRank: Number(lv.editorial_rank) || (idx + 1) * 10,
            isRecommendedStart: Boolean(lv.is_recommended_start),
            editorialNote: lv.editorial_note || '',
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed saving video order');
      setBanner({ type: 'ok', text: `Saved order & curation for ${data.updatedCount} video(s).` });
      void loadData();
    } catch (err) {
      setBanner({ type: 'err', text: err instanceof Error ? err.message : 'Failed saving order' });
    } finally {
      setSavingOrder(false);
    }
  };

  const handleRemoveVideoFromLibrary = async (videoId: string, title?: string) => {
    if (!activeLib?.id) return;
    setBanner(null);
    try {
      const token = await getAccessToken();
      const res = await fetch(
        `/api/admin/knowledge/libraries/${encodeURIComponent(activeLib.id)}/videos/${encodeURIComponent(videoId)}`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed removing video from topic');
      setLibVideos((prev) => prev.filter((item) => item.video_id !== videoId));
      setBanner({
        type: 'ok',
        text: `Removed "${title || videoId}" from this topic library.`,
      });
      void loadData();
    } catch (err) {
      setBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed removing video',
      });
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
          tradition: newTradition,
          lifeAreas: ['identity', 'career'],
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setShowNewModal(false);
        setNewSlug('');
        setNewTitle('');
        setNewSubtitle('');
        setBanner({ type: 'ok', text: `Created library '${data.library?.title || newTitle}'.` });
        await loadData();
      } else {
        setBanner({ type: 'err', text: data.error || 'Failed creating library' });
      }
    } catch {
      setBanner({ type: 'err', text: 'Failed creating library' });
    }
  };

  const slugCounts: Record<string, { approved: number; needs_review: number }> =
    coverageData?.slugCounts || {};

  const renderGridMatrix = (
    rowLabels: readonly string[],
    colLabels: readonly string[],
    buildCell: (row: string, col: string, rIdx: number, cIdx: number) => { slug: string; title: string; shortLabel: string }
  ) => (
    <div className="overflow-x-auto border border-[#3D3830]/10 rounded-2xl">
      <table className="w-full border-collapse text-[11px]">
        <thead>
          <tr className="bg-[#FAF7F2] border-b border-[#3D3830]/10">
            <th className="py-2.5 px-3 text-left font-bold text-[#8B8275] sticky left-0 bg-[#FAF7F2] z-10 min-w-[110px]">
              Entity
            </th>
            {colLabels.map((col) => (
              <th key={col} className="py-2.5 px-2 text-center font-bold text-[#5C5449] min-w-[54px]">
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#3D3830]/10">
          {rowLabels.map((row, rIdx) => (
            <tr key={row} className="hover:bg-[#FAF7F2]/60">
              <td className="py-2 px-3 font-bold text-[#3D3830] sticky left-0 bg-[#FDFBF7] border-r border-[#3D3830]/10">
                {row}
              </td>
              {colLabels.map((col, cIdx) => {
                const cell = buildCell(row, col, rIdx, cIdx);
                const c = slugCounts[cell.slug] || { approved: 0, needs_review: 0 };
                return (
                  <td key={col} className="p-1 text-center">
                    <button
                      type="button"
                      onClick={() => void handleOpenLibrary({ slug: cell.slug, title: cell.title })}
                      title={`${cell.title} — ${c.approved} approved, ${c.needs_review} pending`}
                      className={`w-full rounded-lg border px-1.5 py-1.5 font-mono text-[10px] font-bold transition-all cursor-pointer ${getCellColorClass(
                        c.approved,
                        c.needs_review
                      )}`}
                    >
                      {c.approved}
                      {c.needs_review > 0 ? <span className="opacity-70">+{c.needs_review}</span> : ''}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  const primaryKeyword =
    (Array.isArray(activeLib?.search_keywords) && activeLib.search_keywords[0]) ||
    `${activeLib?.title || ''} ${activeLib?.tradition === 'western' ? 'western astrology' : 'vedic astrology'}`;

  return (
    <div className="space-y-6">
      {banner && !activeLib && (
        <div
          className={`p-4 rounded-2xl text-xs flex items-center justify-between gap-3 border ${
            banner.type === 'ok'
              ? 'bg-[#2D6A4F]/10 border-[#2D6A4F]/20 text-[#2D6A4F]'
              : 'bg-[#A94438]/10 border-[#A94438]/20 text-[#A94438]'
          }`}
        >
          <span className="flex items-center gap-2 font-medium">
            {banner.type === 'ok' ? <CheckCircle2 className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
            {banner.text}
          </span>
          <button type="button" onClick={() => setBanner(null)} className="text-current opacity-70 hover:opacity-100">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Top Bar */}
      <div className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/15 p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2 bg-[#F1ECE3] p-1.5 rounded-2xl">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-2 ${
                viewMode === 'list' ? 'bg-[#3D3830] text-[#FAF7F2] shadow-sm' : 'text-[#5C5449] hover:text-[#3D3830]'
              }`}
            >
              <List className="h-3.5 w-3.5" /> Library Directory
            </button>
            <button
              type="button"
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
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2 border-t border-[#3D3830]/10">
            <div>
              <label className="block text-[11px] font-semibold text-[#8B8275] mb-1">Search Libraries</label>
              <div className="relative">
                <Search className="absolute left-3.5 top-3 h-3.5 w-3.5 text-[#8B8275]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
                  placeholder="Search titles or slugs..."
                  className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] pl-9 pr-4 py-2 text-xs text-[#3D3830] focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#8B8275] mb-1">Category</label>
              <CustomSelect
                value={categoryFilter}
                onChange={(v) => { setCategoryFilter(v); setPage(1); }}
                options={[
                  { value: '', label: 'All Categories' },
                  { value: 'foundations', label: 'Vedic Foundations' },
                  { value: 'planet_house', label: 'Planet × House' },
                  { value: 'planet_sign', label: 'Planet × Sign' },
                  { value: 'sign_house', label: 'Sign × House' },
                  { value: 'ascendant_lord', label: 'Ascendant Lord' },
                  { value: 'house_lordship', label: 'House Lordship' },
                  { value: 'nakshatra', label: 'Nakshatras' },
                  { value: 'nakshatra_pada', label: 'Nakshatra Padas' },
                  { value: 'planet_nakshatra', label: 'Planet × Nakshatra' },
                  { value: 'planetary_condition', label: 'Planetary Conditions' },
                  { value: 'planetary_relationship', label: 'Conjunctions & Aspects' },
                  { value: 'yoga_dosha', label: 'Yogas & Doshas' },
                  { value: 'divisional', label: 'Divisional Charts' },
                  { value: 'dasha_timing', label: 'Dasha Timing' },
                  { value: 'transit_principles', label: 'Transit Principles' },
                  { value: 'specialised_method', label: 'Jaimini / KP / Ashtakavarga' },
                  { value: 'western_foundation', label: 'Western Foundations' },
                  { value: 'western_placement', label: 'Western Placements' },
                  { value: 'western_aspect_condition', label: 'Western Aspects & Transits' },
                  { value: 'custom', label: 'Custom Libraries' },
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
                  { value: 'shared', label: 'Shared' },
                ]}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#8B8275] mb-1">Population Filter</label>
              <CustomSelect
                value={populatedOnly}
                onChange={(v) => { setPopulatedOnly(v); setPage(1); }}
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
        <div className="space-y-4">
          <div className="flex items-center justify-between px-2 text-xs text-[#8B8275]">
            <div>
              Showing page {page} of {Math.max(1, Math.ceil(total / limit))} ({total} matching libraries)
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {loading ? (
              <div className="col-span-full py-20 text-center text-[#8B8275]">Loading libraries...</div>
            ) : libraries.length === 0 ? (
              <div className="col-span-full rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/15 py-20 text-center text-[#8B8275]">
                No libraries found. Click &ldquo;Sync Master Taxonomy&rdquo; above if the database has not been seeded yet.
              </div>
            ) : (
              libraries.map((l) => (
                <div
                  key={l.id}
                  onClick={() => void handleOpenLibrary(l)}
                  className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/15 p-5 shadow-sm hover:border-[#B8965A] transition-all cursor-pointer flex flex-col justify-between gap-4 group"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase bg-[#F1ECE3] text-[#5C5449]">
                        {l.category}
                      </span>
                      <span className="text-[11px] font-mono text-[#8B8275] truncate">{l.slug}</span>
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
              <span className="text-xs font-semibold text-[#5C5449]">
                Page {page} of {Math.ceil(total / limit)}
              </span>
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
      ) : (
        /* Interactive Coverage Matrix View */
        <div className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/15 p-6 shadow-sm space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-[#3D3830]">Astrological Coverage Matrix</h3>
              <p className="text-xs text-[#5C5449]">
                Click any cell to inspect curated videos or research missing placements via Google &amp; YouTube search.
              </p>
            </div>

            <div className="flex items-center gap-3 text-[11px]">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FAF7F2] border border-[#3D3830]/10 text-[#8B8275]">
                0 Empty
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#B8965A]/15 border border-[#B8965A]/40 text-[#8B6528]">
                1–2 / Pending
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#2D6A4F]/15 border border-[#2D6A4F]/35 text-[#2D6A4F]">
                3+ Approved
              </span>
            </div>
          </div>

          {/* Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            {coverageData?.matrixSummary &&
              Object.entries(coverageData.matrixSummary).map(([key, val]: [string, any]) => (
                <div key={key} className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/10 space-y-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#8B8275] truncate">{key}</div>
                  <div className="flex items-baseline justify-between">
                    <span className="text-lg font-bold text-[#3D3830] font-mono">{val.counts?.approved || 0}</span>
                    <span className="text-[10px] text-[#B8965A] font-semibold">+{val.counts?.needs_review || 0} rev</span>
                  </div>
                </div>
              ))}
          </div>

          {/* Matrix Switcher */}
          <div className="flex flex-wrap items-center gap-2 border-b border-[#3D3830]/10 pb-3">
            {(
              [
                ['planet_house', 'Planet × House (9×12)'],
                ['planet_sign', 'Planet × Sign (9×12)'],
                ['sign_house', 'Sign × House (12×12)'],
                ['house_lordship', 'House Lord × House (12×12)'],
                ['nakshatra', 'Nakshatras (27)'],
                ['dasha_timing', 'Dashas (9×9)'],
                ['western_placement', 'Western (10×12)'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setMatrixTab(k)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors ${
                  matrixTab === k
                    ? 'bg-[#3D3830] text-[#FAF7F2]'
                    : 'bg-[#F1ECE3] text-[#5C5449] hover:text-[#3D3830]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {matrixTab === 'planet_house' &&
            renderGridMatrix(VEDIC_PLANETS, HOUSE_ORDINALS, (planet, ord) => ({
              slug: `vedic-${slugify(planet)}-in-${ord}-house`,
              title: `${planet} in the ${ord} House`,
              shortLabel: `${planet} H${ord}`,
            }))}

          {matrixTab === 'planet_sign' &&
            renderGridMatrix(VEDIC_PLANETS, SIGNS.map((s) => s.slice(0, 3)), (planet, _short, _r, cIdx) => {
              const sign = SIGNS[cIdx];
              return {
                slug: `vedic-${slugify(planet)}-in-${slugify(sign)}`,
                title: `${planet} in ${sign}`,
                shortLabel: `${planet} ${sign}`,
              };
            })}

          {matrixTab === 'sign_house' &&
            renderGridMatrix(SIGNS, HOUSE_ORDINALS, (sign, ord) => ({
              slug: `vedic-${slugify(sign)}-in-${ord}-house`,
              title: `${sign} in the ${ord} House`,
              shortLabel: `${sign} ${ord}`,
            }))}

          {matrixTab === 'house_lordship' &&
            renderGridMatrix(
              HOUSE_ORDINALS.map((o) => `${o} Lord`),
              HOUSE_ORDINALS,
              (_row, ordIn, rIdx) => {
                const ordLord = HOUSE_ORDINALS[rIdx];
                return {
                  slug: `vedic-${ordLord}-lord-in-${ordIn}-house`,
                  title: `${ordLord} Lord in ${ordIn} House`,
                  shortLabel: `${ordLord}→${ordIn}`,
                };
              }
            )}

          {matrixTab === 'nakshatra' && (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-2.5">
              {NAKSHATRAS.map((nak, idx) => {
                const slug = `vedic-nakshatra-${slugify(nak)}`;
                const c = slugCounts[slug] || { approved: 0, needs_review: 0 };
                return (
                  <button
                    key={nak}
                    type="button"
                    onClick={() => void handleOpenLibrary({ slug, title: `${nak} Nakshatra` })}
                    className={`p-3 rounded-2xl border text-left transition-all cursor-pointer space-y-1 ${getCellColorClass(
                      c.approved,
                      c.needs_review
                    )}`}
                  >
                    <div className="text-[10px] font-mono opacity-75">#{idx + 1}</div>
                    <div className="text-xs font-bold text-[#3D3830] truncate">{nak}</div>
                    <div className="text-[10px] font-mono">
                      {c.approved} app · {c.needs_review} rev
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {matrixTab === 'dasha_timing' &&
            renderGridMatrix(
              VEDIC_PLANETS.map((p) => `${p} MD`),
              VEDIC_PLANETS.map((p) => `${p.slice(0, 3)} AD`),
              (_r, _c, rIdx, cIdx) => {
                const md = VEDIC_PLANETS[rIdx];
                const ad = VEDIC_PLANETS[cIdx];
                return {
                  slug: `vedic-${slugify(md)}-md-${slugify(ad)}-ad`,
                  title: `${md} Mahadasha – ${ad} Antardasha`,
                  shortLabel: `${md}/${ad}`,
                };
              }
            )}

          {matrixTab === 'western_placement' &&
            renderGridMatrix(WESTERN_PLANETS, HOUSE_ORDINALS, (planet, ord) => ({
              slug: `western-${slugify(planet)}-in-${ord}-house`,
              title: `${planet} in ${ord} House (Western)`,
              shortLabel: `${planet} H${ord}`,
            }))}
        </div>
      )}

      {/* Library Detail Drawer / Modal */}
      {activeLib && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#3D3830]/40 backdrop-blur-sm p-4">
          <div className="w-full max-w-4xl rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/15 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#3D3830]/10 bg-[#F1ECE3]/70">
              <div className="min-w-0">
                <h3 className="text-base font-bold text-[#3D3830] truncate">{activeLib.title}</h3>
                <p className="text-xs text-[#5C5449] font-mono">{activeLib.slug}</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveLib(null)}
                className="p-2 rounded-xl hover:bg-[#3D3830]/15 text-[#5C5449]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6 flex-1">
              {banner && (
                <div
                  className={`p-3 rounded-xl text-xs flex items-center gap-2 border ${
                    banner.type === 'ok'
                      ? 'bg-[#2D6A4F]/10 border-[#2D6A4F]/20 text-[#2D6A4F]'
                      : 'bg-[#A94438]/10 border-[#A94438]/20 text-[#A94438]'
                  }`}
                >
                  {banner.type === 'ok' ? <CheckCircle2 className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
                  <span>{banner.text}</span>
                </div>
              )}

              {/* Research Actions */}
              <div className="flex flex-wrap items-center gap-3">
                <a
                  href={`https://www.google.com/search?q=${encodeURIComponent(primaryKeyword)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-4 py-2 rounded-xl bg-[#F1ECE3] hover:bg-[#EAE3D7] text-[#3D3830] text-xs font-semibold flex items-center gap-1.5"
                >
                  <Globe className="h-3.5 w-3.5" /> Research on Google
                </a>
                <a
                  href={`https://www.youtube.com/results?search_query=${encodeURIComponent(primaryKeyword)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-4 py-2 rounded-xl bg-[#F1ECE3] hover:bg-[#EAE3D7] text-[#3D3830] text-xs font-semibold flex items-center gap-1.5"
                >
                  <Video className="h-3.5 w-3.5" /> Search on YouTube
                </a>
              </div>

              {/* Editable Library Metadata */}
              {activeLib.id && (
                <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/10 space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-[#3D3830] uppercase tracking-wider">Library Metadata</h4>
                    <label className="flex items-center gap-2 text-xs text-[#3D3830] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editActive}
                        onChange={(e) => setEditActive(e.target.checked)}
                        className="h-3.5 w-3.5 rounded border-[#3D3830]/30"
                      />
                      Active
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#5C5449] mb-1">Title</label>
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-2 text-xs text-[#3D3830]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#5C5449] mb-1">Subtitle</label>
                      <input
                        type="text"
                        value={editSubtitle}
                        onChange={(e) => setEditSubtitle(e.target.value)}
                        className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-2 text-xs text-[#3D3830]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-[#5C5449] mb-1.5">Life Areas</label>
                    <div className="flex flex-wrap gap-1.5">
                      {KNOWLEDGE_LIFE_AREAS.map((area) => {
                        const selected = editLifeAreas.includes(area);
                        return (
                          <button
                            key={area}
                            type="button"
                            onClick={() =>
                              setEditLifeAreas((prev) =>
                                prev.includes(area) ? prev.filter((a) => a !== area) : [...prev, area]
                              )
                            }
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                              selected
                                ? 'bg-[#3D3830] text-[#FAF7F2] border-[#3D3830]'
                                : 'bg-[#FDFBF7] text-[#5C5449] border-[#3D3830]/15 hover:bg-[#F1ECE3]'
                            }`}
                          >
                            {KNOWLEDGE_LIFE_AREA_LABELS[area]}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-[#5C5449] mb-1">Editorial Notes</label>
                    <textarea
                      rows={2}
                      value={editNotes}
                      onChange={(e) => setEditNotes(e.target.value)}
                      className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] p-2.5 text-xs text-[#3D3830]"
                    />
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={savingMeta}
                      onClick={() => void handleSaveLibraryMetadata()}
                      className="px-4 py-2 rounded-xl bg-[#4A453D] hover:bg-[#38342E] text-[#FAF7F2] text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <Save className="h-3.5 w-3.5" />
                      {savingMeta ? 'Saving...' : 'Save Library Details'}
                    </button>
                  </div>
                </div>
              )}

              {/* Curated Videos Ordering & Notes */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-[#3D3830] uppercase tracking-wider">
                    Curated &amp; Linked Videos ({libVideos.length})
                  </h4>
                  {libVideos.length > 0 && activeLib.id && (
                    <button
                      type="button"
                      disabled={savingOrder}
                      onClick={() => void handleSaveVideoOrder()}
                      className="px-4 py-2 rounded-xl bg-[#2D6A4F] hover:bg-[#23533D] text-white text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <Save className="h-3.5 w-3.5" />
                      {savingOrder ? 'Saving Order...' : 'Save Ranking & Notes'}
                    </button>
                  )}
                </div>

                {loadingDrawer ? (
                  <div className="py-8 text-center text-xs text-[#8B8275]">Loading library videos...</div>
                ) : libVideos.length === 0 ? (
                  <div className="p-6 rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/10 text-center text-xs text-[#8B8275]">
                    No videos linked to this library yet.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {libVideos.map((lv: any, idx: number) => (
                      <div
                        key={lv.video_id || idx}
                        className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/10 space-y-2.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-[#3D3830] truncate">
                                {lv.knowledge_videos?.title || lv.video_id}
                              </span>
                              {lv.knowledge_videos?.youtube_video_id && (
                                <a
                                  href={`https://www.youtube.com/watch?v=${lv.knowledge_videos.youtube_video_id}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-[#8B8275] hover:text-[#3D3830] shrink-0"
                                  title="Watch on YouTube"
                                >
                                  <ExternalLink className="h-3.5 w-3.5" />
                                </a>
                              )}
                            </div>
                            <div className="text-[11px] text-[#8B8275]">
                              Status: <strong className="uppercase">{lv.knowledge_videos?.publication_status || 'unknown'}</strong> · Scope: {lv.teaching_scope}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                setLibVideos((prev) =>
                                  prev.map((item, i) =>
                                    i === idx ? { ...item, is_recommended_start: !item.is_recommended_start } : item
                                  )
                                )
                              }
                              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 border ${
                                lv.is_recommended_start
                                  ? 'bg-[#2D6A4F]/15 text-[#2D6A4F] border-[#2D6A4F]/30'
                                  : 'bg-[#FDFBF7] text-[#8B8275] border-[#3D3830]/15'
                              }`}
                            >
                              <Star className="h-3 w-3" /> Start Here
                            </button>

                            <input
                              type="number"
                              value={lv.editorial_rank ?? 100}
                              onChange={(e) =>
                                setLibVideos((prev) =>
                                  prev.map((item, i) =>
                                    i === idx ? { ...item, editorial_rank: Number(e.target.value) } : item
                                  )
                                )
                              }
                              className="w-16 rounded-lg border border-[#3D3830]/15 bg-[#FDFBF7] px-2 py-1 text-center font-mono text-[11px]"
                              title="Editorial Rank"
                            />

                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => handleMoveVideo(idx, -1)}
                              className="p-1.5 rounded-lg bg-[#FDFBF7] border border-[#3D3830]/15 disabled:opacity-40"
                              title="Move Up"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === libVideos.length - 1}
                              onClick={() => handleMoveVideo(idx, 1)}
                              className="p-1.5 rounded-lg bg-[#FDFBF7] border border-[#3D3830]/15 disabled:opacity-40"
                              title="Move Down"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                void handleRemoveVideoFromLibrary(lv.video_id, lv.knowledge_videos?.title)
                              }
                              className="p-1.5 rounded-lg bg-[#A94438]/10 hover:bg-[#A94438]/20 text-[#A94438] border border-[#A94438]/25 transition-colors"
                              title="Remove unrelated video from this topic library"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        <input
                          type="text"
                          value={lv.editorial_note || ''}
                          onChange={(e) =>
                            setLibVideos((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, editorial_note: e.target.value } : item))
                            )
                          }
                          placeholder="Library-specific note for learners..."
                          className="w-full rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-1.5 text-[11px] text-[#3D3830]"
                        />
                      </div>
                    ))}
                  </div>
                )}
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
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#5C5449] mb-1">Category</label>
                  <CustomSelect
                    value={newCategory}
                    onChange={setNewCategory}
                    options={[
                      { value: 'custom', label: 'Custom' },
                      { value: 'foundations', label: 'Foundations' },
                      { value: 'yoga_dosha', label: 'Yoga / Dosha' },
                      { value: 'specialised_method', label: 'Specialised Method' },
                    ]}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5C5449] mb-1">Tradition</label>
                  <CustomSelect
                    value={newTradition}
                    onChange={setNewTradition}
                    options={[
                      { value: 'vedic', label: 'Vedic' },
                      { value: 'western', label: 'Western' },
                      { value: 'shared', label: 'Shared' },
                    ]}
                  />
                </div>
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
