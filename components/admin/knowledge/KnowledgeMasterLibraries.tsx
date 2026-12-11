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
  Play,
  Download,
  Loader2,
  Ban,
  Eye,
  EyeOff,
  CheckSquare,
  Square,
  LayoutGrid,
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

const STARTER_ASTROLOGY_THEMES = [
  'Foundational Learning',
  'Astrology & Psychology',
  'Mythology & Symbolism',
  'Beauty & Archetypes',
  'Relationships & Synastry',
  'Spirituality & Dharma',
  'Research & Case Studies',
  'Advanced Astrology',
] as const;

function slugify(val: string): string {
  return val.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

function formatDurationShort(durationSec?: number | null): string {
  if (!durationSec || !Number.isFinite(durationSec) || durationSec <= 0) return '';
  const total = Math.round(durationSec);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

function getPublicationBadgeStyle(status?: string): string {
  switch (status) {
    case 'approved':
      return 'bg-[#2D6A4F]/15 text-[#2D6A4F] border-[#2D6A4F]/30';
    case 'classified':
    case 'needs_review':
    case 'imported':
      return 'bg-[#B8965A]/15 text-[#8B6528] border-[#B8965A]/35';
    case 'excluded':
    case 'unavailable':
      return 'bg-[#A94438]/12 text-[#A94438] border-[#A94438]/25';
    default:
      return 'bg-[#F1ECE3] text-[#5C5449] border-[#3D3830]/15';
  }
}

function getCellColorClass(approved: number, pending: number): string {
  if (approved >= 3) return 'bg-[#2D6A4F]/15 border-[#2D6A4F]/35 text-[#2D6A4F]';
  if (approved >= 1 || pending >= 1) return 'bg-[#B8965A]/15 border-[#B8965A]/40 text-[#8B6528]';
  return 'bg-[#FAF7F2] border-[#3D3830]/10 text-[#8B8275] hover:border-[#3D3830]/30';
}

export const KnowledgeMasterLibraries: React.FC<KnowledgeMasterLibrariesProps> = ({
  getAccessToken,
}) => {
  const [scopeFilter, setScopeFilter] = useState<'placement' | 'astrology'>('placement');
  const [viewMode, setViewMode] = useState<'list' | 'coverage'>('list');
  const [cardLayout, setCardLayout] = useState<'grid' | 'list'>('grid');
  const [sortBy, setSortBy] = useState<'default' | 'most_videos' | 'pending_desc' | 'empty_first' | 'approved_desc'>('default');
  const [matrixTab, setMatrixTab] = useState<MatrixKey>('planet_house');
  const [libraries, setLibraries] = useState<any[]>([]);
  const [knownThemeGroups, setKnownThemeGroups] = useState<string[]>([...STARTER_ASTROLOGY_THEMES]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(36);
  const [coverageData, setCoverageData] = useState<any | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [themeFilter, setThemeFilter] = useState('');
  const [traditionFilter, setTraditionFilter] = useState('');
  const [populatedOnly, setPopulatedOnly] = useState('all');
  const [loading, setLoading] = useState(true);
  const [savingCollectionOrder, setSavingCollectionOrder] = useState(false);
  const [collectionOrderDirty, setCollectionOrderDirty] = useState(false);
  const [selectedLibraryIds, setSelectedLibraryIds] = useState<string[]>([]);
  const [bulkActionRunning, setBulkActionRunning] = useState(false);
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Library Detail Drawer
  const [activeLib, setActiveLib] = useState<any | null>(null);
  const [libVideos, setLibVideos] = useState<any[]>([]);
  const [loadingDrawer, setLoadingDrawer] = useState(false);
  const [savingMeta, setSavingMeta] = useState(false);
  const [savingOrder, setSavingOrder] = useState(false);
  const [approvingAll, setApprovingAll] = useState(false);
  const [updatingVideoId, setUpdatingVideoId] = useState<string | null>(null);
  const [previewVideo, setPreviewVideo] = useState<{
    youtubeVideoId: string;
    title: string;
    channelTitle?: string;
  } | null>(null);

  // Direct YouTube Importer inside Library Detail Drawer
  const [showDrawerImporter, setShowDrawerImporter] = useState(false);
  const [drawerImportUrls, setDrawerImportUrls] = useState('');
  const [drawerImportTradition, setDrawerImportTradition] = useState('vedic');
  const [drawerImportStarting, setDrawerImportStarting] = useState(false);
  const [drawerImportJob, setDrawerImportJob] = useState<any | null>(null);

  // Editable library fields inside drawer
  const [editTitle, setEditTitle] = useState('');
  const [editSubtitle, setEditSubtitle] = useState('');
  const [editScope, setEditScope] = useState<'placement' | 'astrology'>('placement');
  const [editThemeGroup, setEditThemeGroup] = useState('');
  const [editCoverAccent, setEditCoverAccent] = useState('');
  const [editSortOrder, setEditSortOrder] = useState<number>(1000);
  const [editNotes, setEditNotes] = useState('');
  const [editLifeAreas, setEditLifeAreas] = useState<KnowledgeLifeArea[]>([]);
  const [editActive, setEditActive] = useState(true);

  // Inline Registry Video Picker inside Library Detail Drawer
  const [showRegistryPicker, setShowRegistryPicker] = useState(false);
  const [registrySearch, setRegistrySearch] = useState('');
  const [registryStatusFilter, setRegistryStatusFilter] = useState('');
  const [registryPage, setRegistryPage] = useState(1);
  const [registryTotal, setRegistryTotal] = useState(0);
  const [registryResults, setRegistryResults] = useState<any[]>([]);
  const [loadingRegistry, setLoadingRegistry] = useState(false);
  const [selectedRegistryIds, setSelectedRegistryIds] = useState<string[]>([]);
  const [linkingVideos, setLinkingVideos] = useState(false);

  // New Custom Library / Cosmic Library Folder modal
  const [showNewModal, setShowNewModal] = useState(false);
  const [newScope, setNewScope] = useState<'placement' | 'astrology'>('placement');
  const [newSlug, setNewSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSubtitle, setNewSubtitle] = useState('');
  const [newThemeGroup, setNewThemeGroup] = useState('');
  const [newCoverAccent, setNewCoverAccent] = useState('');
  const [newSortOrder, setNewSortOrder] = useState<number>(100);
  const [newCategory, setNewCategory] = useState('custom');
  const [newTradition, setNewTradition] = useState('vedic');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const token = await getAccessToken();
      const headers = { Authorization: `Bearer ${token}` };

      const effectiveLimit = scopeFilter === 'astrology' ? 200 : limit;
      const params = new URLSearchParams({
        collectionScope: scopeFilter,
        populatedOnly,
        sortBy,
        page: String(page),
        limit: String(effectiveLimit),
      });
      if (scopeFilter === 'placement' && categoryFilter) params.set('category', categoryFilter);
      if (scopeFilter === 'astrology' && themeFilter) params.set('themeGroup', themeFilter);
      if (traditionFilter) params.set('tradition', traditionFilter);
      if (searchQuery) params.set('search', searchQuery);

      const [libRes, covRes] = await Promise.all([
        fetch(`/api/admin/knowledge/libraries?${params.toString()}`, { headers }),
        scopeFilter === 'placement'
          ? fetch('/api/admin/knowledge/libraries/coverage', { headers })
          : Promise.resolve(null),
      ]);

      const [libData, covData] = await Promise.all([
        libRes.ok ? libRes.json() : { libraries: [], total: 0 },
        covRes && covRes.ok ? covRes.json() : null,
      ]);

      const loadedLibs = (libData.libraries || []) as any[];
      setLibraries(loadedLibs);
      setCollectionOrderDirty(false);
      setTotal(libData.total ?? loadedLibs.length);
      if (covData) setCoverageData(covData);

      if (scopeFilter === 'astrology') {
        const discoveredThemes = loadedLibs
          .map((l) => String(l.theme_group || '').trim())
          .filter(Boolean);
        setKnownThemeGroups((prev) =>
          Array.from(new Set([...STARTER_ASTROLOGY_THEMES, ...prev, ...discoveredThemes]))
        );
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [
    getAccessToken,
    scopeFilter,
    categoryFilter,
    themeFilter,
    traditionFilter,
    populatedOnly,
    sortBy,
    searchQuery,
    page,
    limit,
  ]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleOpenLibrary = async (libOrStub: { id?: string; slug: string; title?: string }) => {
    setBanner(null);
    setLoadingDrawer(true);
    setActiveLib(libOrStub);
    setEditTitle(libOrStub.title || libOrStub.slug);
    setEditSubtitle('');
    setEditScope(scopeFilter);
    setEditThemeGroup('');
    setEditCoverAccent('');
    setEditSortOrder(1000);
    setEditNotes('');
    setEditLifeAreas([]);
    setEditActive(true);
    setLibVideos([]);
    setShowRegistryPicker(false);
    setShowDrawerImporter(false);
    setDrawerImportUrls('');
    setDrawerImportJob(null);
    setDrawerImportTradition('vedic');
    setRegistryPage(1);
    setSelectedRegistryIds([]);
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
        setEditScope(data.library.collection_scope === 'astrology' ? 'astrology' : 'placement');
        setEditThemeGroup(data.library.theme_group || '');
        setEditCoverAccent(data.library.cover_accent || '');
        setEditSortOrder(
          typeof data.library.sort_order === 'number' ? data.library.sort_order : 1000
        );
        setEditNotes(data.library.editorial_notes || '');
        setEditLifeAreas(Array.isArray(data.library.life_areas) ? data.library.life_areas : []);
        setEditActive(data.library.is_active !== false);
        setDrawerImportTradition(
          data.library.tradition === 'western' || data.library.tradition === 'shared'
            ? data.library.tradition
            : 'vedic'
        );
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
          collectionScope: editScope,
          themeGroup: editThemeGroup,
          coverAccent: editCoverAccent,
          sortOrder: Number.isFinite(Number(editSortOrder)) ? Number(editSortOrder) : 1000,
          editorialNotes: editNotes,
          lifeAreas: editLifeAreas,
          isActive: editActive,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save library');
      setActiveLib(data.library);
      setBanner({ type: 'ok', text: 'Collection details updated.' });
      void loadData();
    } catch (err) {
      setBanner({ type: 'err', text: err instanceof Error ? err.message : 'Failed to save library' });
    } finally {
      setSavingMeta(false);
    }
  };

  const handleMoveCollection = (index: number, direction: -1 | 1) => {
    const nextIdx = index + direction;
    if (nextIdx < 0 || nextIdx >= libraries.length) return;
    const copy = [...libraries];
    const [moved] = copy.splice(index, 1);
    copy.splice(nextIdx, 0, moved);
    const reordered = copy.map((item, idx) => ({
      ...item,
      sort_order: (idx + 1) * 10,
    }));
    setLibraries(reordered);
    setCollectionOrderDirty(true);
  };

  const handleSaveCollectionOrder = async () => {
    if (libraries.length === 0) return;
    setSavingCollectionOrder(true);
    setBanner(null);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/knowledge/libraries/reorder', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          items: libraries.map((lib, idx) => ({
            id: lib.id,
            sortOrder: Number(lib.sort_order) || (idx + 1) * 10,
          })),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed saving collection order');
      setCollectionOrderDirty(false);
      setBanner({ type: 'ok', text: `Saved display order for ${data.updatedCount ?? libraries.length} collection(s).` });
      void loadData();
    } catch (err) {
      setBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed saving collection order',
      });
    } finally {
      setSavingCollectionOrder(false);
    }
  };

  const searchRegistryVideos = useCallback(async () => {
    if (!showRegistryPicker) return;
    setLoadingRegistry(true);
    try {
      const token = await getAccessToken();
      const params = new URLSearchParams({
        isShort: 'false',
        limit: '25',
        page: String(registryPage),
      });
      if (registrySearch.trim()) params.set('search', registrySearch.trim());
      if (registryStatusFilter) params.set('publicationStatus', registryStatusFilter);
      const res = await fetch(`/api/admin/knowledge/videos?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setRegistryResults(data.videos || []);
        setRegistryTotal(Number(data.total ?? (data.videos || []).length));
      }
    } catch {
      // ignore
    } finally {
      setLoadingRegistry(false);
    }
  }, [getAccessToken, registryPage, registrySearch, registryStatusFilter, showRegistryPicker]);

  useEffect(() => {
    if (!showRegistryPicker) return;
    const t = window.setTimeout(() => {
      void searchRegistryVideos();
    }, 220);
    return () => window.clearTimeout(t);
  }, [searchRegistryVideos, showRegistryPicker]);

  const handleLinkSelectedRegistryVideos = async () => {
    if (!activeLib?.id || selectedRegistryIds.length === 0) return;
    setLinkingVideos(true);
    setBanner(null);
    try {
      const token = await getAccessToken();
      const res = await fetch(`/api/admin/knowledge/libraries/${encodeURIComponent(activeLib.id)}/videos`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          videoIds: selectedRegistryIds,
          teachingScope: 'direct',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed linking videos');
      if (Array.isArray(data.videos)) {
        setLibVideos(data.videos);
      }
      setSelectedRegistryIds([]);
      const autoAppSuffix =
        typeof data.autoApprovedCount === 'number' && data.autoApprovedCount > 0
          ? ` (${data.autoApprovedCount} auto-approved for Cosmic Library visibility)`
          : '';
      setBanner({
        type: 'ok',
        text: `Linked ${data.addedCount ?? 0} existing registry video(s) into "${activeLib.title}"${autoAppSuffix}.`,
      });
      void loadData();
    } catch (err) {
      setBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed linking videos to collection',
      });
    } finally {
      setLinkingVideos(false);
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

  const eligiblePendingCount = libVideos.filter((lv) => {
    const kv = lv.knowledge_videos;
    if (!kv) return false;
    const st = kv.publication_status;
    return (
      (st === 'imported' || st === 'classified' || st === 'needs_review') &&
      kv.yt_availability === 'ok' &&
      !kv.is_short &&
      !kv.is_horoscope_or_ephemeral &&
      !kv.editorial_manual_lock
    );
  }).length;

  const handleApproveAllInLibrary = async () => {
    if (!activeLib?.id) return;
    setApprovingAll(true);
    setBanner(null);
    try {
      const token = await getAccessToken();
      const res = await fetch(`/api/admin/knowledge/libraries/${encodeURIComponent(activeLib.id)}/approve-all`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ includeLocked: false }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed approving videos in topic');

      const detailRes = await fetch(`/api/admin/knowledge/libraries/${encodeURIComponent(activeLib.id)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const detailData = await detailRes.json().catch(() => ({}));
      if (detailRes.ok && Array.isArray(detailData.videos)) {
        setLibVideos(detailData.videos);
      }

      setBanner({
        type: 'ok',
        text: `Approved ${data.updatedCount ?? 0} pending/classified video(s) in "${data.libraryTitle || activeLib.title}" (${data.skippedCount ?? 0} skipped).`,
      });
      void loadData();
    } catch (err) {
      setBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed bulk approving topic videos',
      });
    } finally {
      setApprovingAll(false);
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

  const handleUpdateVideoStatus = async (
    videoId: string,
    nextStatus: 'approved' | 'excluded',
    title?: string
  ) => {
    if (!videoId) return;
    setUpdatingVideoId(videoId);
    setBanner(null);
    try {
      const token = await getAccessToken();
      const res = await fetch(`/api/admin/knowledge/videos/${encodeURIComponent(videoId)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          publicationStatus: nextStatus,
          editorialManualLock: true,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Failed marking video as ${nextStatus}`);

      setLibVideos((prev) =>
        prev.map((item) =>
          item.video_id === videoId
            ? {
                ...item,
                knowledge_videos: {
                  ...(item.knowledge_videos || {}),
                  publication_status: nextStatus,
                  editorial_manual_lock: true,
                },
              }
            : item
        )
      );
      setBanner({
        type: 'ok',
        text:
          nextStatus === 'approved'
            ? `Approved "${title || videoId}".`
            : `Excluded "${title || videoId}".`,
      });
      void loadData();
    } catch (err) {
      setBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed updating video status',
      });
    } finally {
      setUpdatingVideoId(null);
    }
  };

  const handleStartDrawerImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeLib?.slug || !drawerImportUrls.trim()) return;
    setDrawerImportStarting(true);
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
          urls: drawerImportUrls.trim(),
          defaultTradition: drawerImportTradition,
          defaultLibrarySlug: activeLib.slug,
          forceDirectLibrarySlug: activeLib.slug,
          linkExistingToTarget: true,
          skipDuplicates: true,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to start library import');
      setDrawerImportJob(data.job || null);
      setDrawerImportUrls('');
      if (data.job?.status === 'completed') {
        const detailRes = await fetch(
          `/api/admin/knowledge/libraries/${encodeURIComponent(activeLib.id || activeLib.slug)}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        const detailData = await detailRes.json().catch(() => ({}));
        if (detailRes.ok && Array.isArray(detailData.videos)) {
          setLibVideos(detailData.videos);
        }
        setBanner({
          type: 'ok',
          text: `Import finished into "${activeLib.title}": ${data.job.newly_added_count ?? 0} added, ${data.job.duplicates_skipped ?? 0} existing linked/checked.`,
        });
        void loadData();
      }
    } catch (err) {
      setBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to start library import',
      });
    } finally {
      setDrawerImportStarting(false);
    }
  };

  useEffect(() => {
    if (!drawerImportJob?.id || !activeLib) return;
    if (drawerImportJob.status !== 'pending' && drawerImportJob.status !== 'running') return;

    const timer = window.setInterval(async () => {
      try {
        const token = await getAccessToken();
        const res = await fetch(`/api/admin/knowledge/imports/${encodeURIComponent(drawerImportJob.id)}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.job) return;
        setDrawerImportJob(data.job);
        if (data.job.status === 'completed' || data.job.status === 'failed') {
          window.clearInterval(timer);
          const detailRes = await fetch(
            `/api/admin/knowledge/libraries/${encodeURIComponent(activeLib.id || activeLib.slug)}`,
            { headers: { Authorization: `Bearer ${token}` } }
          );
          const detailData = await detailRes.json().catch(() => ({}));
          if (detailRes.ok && Array.isArray(detailData.videos)) {
            setLibVideos(detailData.videos);
          }
          if (data.job.status === 'completed') {
            setBanner({
              type: 'ok',
              text: `Import completed into "${activeLib.title}": ${data.job.newly_added_count ?? 0} new video(s), ${data.job.duplicates_skipped ?? 0} existing checked/linked.`,
            });
          } else {
            setBanner({
              type: 'err',
              text: data.job.last_error_message || 'Direct library import failed.',
            });
          }
          void loadData();
        }
      } catch {
        // ignore transient poll error
      }
    }, 1500);

    return () => window.clearInterval(timer);
  }, [drawerImportJob?.id, drawerImportJob?.status, activeLib, getAccessToken, loadData]);

  const toggleLibrarySelection = (libraryId: string) => {
    setSelectedLibraryIds((prev) =>
      prev.includes(libraryId) ? prev.filter((id) => id !== libraryId) : [...prev, libraryId]
    );
  };

  const handleBulkLibraryAction = async (
    action: 'approve_pending' | 'set_active' | 'set_hidden'
  ) => {
    if (selectedLibraryIds.length === 0) return;
    setBulkActionRunning(true);
    setBanner(null);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/knowledge/libraries/bulk-action', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          libraryIds: selectedLibraryIds,
          action,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Bulk folder action failed');
      if (action === 'approve_pending') {
        setBanner({
          type: 'ok',
          text: `Approved ${data.updatedVideosCount ?? 0} eligible pending video(s) across ${data.affectedLibrariesCount ?? selectedLibraryIds.length} selected folder(s).`,
        });
      } else {
        setBanner({
          type: 'ok',
          text: `Updated ${data.affectedLibrariesCount ?? selectedLibraryIds.length} folder(s) to ${action === 'set_active' ? 'Active' : 'Hidden'}.`,
        });
      }
      setSelectedLibraryIds([]);
      await loadData();
    } catch (err) {
      setBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Bulk folder action failed',
      });
    } finally {
      setBulkActionRunning(false);
    }
  };

  const openCreateModal = () => {
    const defaultScope = scopeFilter;
    setNewScope(defaultScope);
    setNewSlug('');
    setSlugTouched(false);
    setNewTitle('');
    setNewSubtitle('');
    setNewThemeGroup(defaultScope === 'astrology' ? 'Astrology & Psychology' : '');
    setNewCoverAccent('');
    setNewSortOrder(defaultScope === 'astrology' ? (libraries.length + 1) * 10 : 1000);
    setNewCategory('custom');
    setNewTradition('vedic');
    setShowNewModal(true);
  };

  const handleCreateCustomLibrary = async (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedSlug = (newSlug || slugify(newTitle)).trim();
    if (!resolvedSlug || !newTitle.trim()) return;
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/knowledge/libraries', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          slug: resolvedSlug,
          title: newTitle.trim(),
          subtitle: newSubtitle.trim(),
          collectionScope: newScope,
          themeGroup: newScope === 'astrology' ? newThemeGroup.trim() : '',
          coverAccent: newScope === 'astrology' ? newCoverAccent.trim() : '',
          sortOrder: Number.isFinite(Number(newSortOrder)) ? Number(newSortOrder) : 1000,
          category: newScope === 'astrology' ? 'custom' : newCategory,
          tradition: newTradition,
          lifeAreas: newScope === 'astrology' ? ['education'] : ['identity', 'career'],
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setShowNewModal(false);
        setNewSlug('');
        setSlugTouched(false);
        setNewTitle('');
        setNewSubtitle('');
        setNewThemeGroup('');
        setNewCoverAccent('');
        setBanner({
          type: 'ok',
          text: `Created ${newScope === 'astrology' ? 'Cosmic Library folder' : 'Placement library'} '${data.library?.title || newTitle}'.`,
        });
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
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            {/* Scope Toggle: Placements vs Cosmic Library */}
            <div className="flex items-center gap-1.5 bg-[#EAE3D7]/80 p-1 rounded-2xl border border-[#3D3830]/10">
              <button
                type="button"
                onClick={() => {
                  setScopeFilter('placement');
                  setThemeFilter('');
                  setSelectedLibraryIds([]);
                  setPage(1);
                }}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  scopeFilter === 'placement'
                    ? 'bg-[#FDFBF7] text-[#3D3830] shadow-xs'
                    : 'text-[#5C5449] hover:text-[#3D3830]'
                }`}
              >
                Placements
              </button>
              <button
                type="button"
                onClick={() => {
                  setScopeFilter('astrology');
                  setViewMode('list');
                  setCategoryFilter('');
                  setSelectedLibraryIds([]);
                  setPage(1);
                }}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  scopeFilter === 'astrology'
                    ? 'bg-[#FDFBF7] text-[#3D3830] shadow-xs'
                    : 'text-[#5C5449] hover:text-[#3D3830]'
                }`}
              >
                Cosmic Library
              </button>
            </div>

            {scopeFilter === 'placement' && (
              <div className="flex items-center gap-2 bg-[#F1ECE3] p-1 rounded-2xl">
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer ${
                    viewMode === 'list' ? 'bg-[#3D3830] text-[#FAF7F2] shadow-sm' : 'text-[#5C5449] hover:text-[#3D3830]'
                  }`}
                >
                  <List className="h-3.5 w-3.5" /> Directory
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('coverage')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer ${
                    viewMode === 'coverage' ? 'bg-[#3D3830] text-[#FAF7F2] shadow-sm' : 'text-[#5C5449] hover:text-[#3D3830]'
                  }`}
                >
                  <Grid className="h-3.5 w-3.5" /> Coverage Matrix
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {scopeFilter === 'astrology' && collectionOrderDirty && (
              <button
                type="button"
                disabled={savingCollectionOrder}
                onClick={() => void handleSaveCollectionOrder()}
                className="px-4 py-2.5 rounded-xl bg-[#2D6A4F] hover:bg-[#23533D] text-white font-semibold text-xs shadow-sm transition-colors flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                <Save className="h-3.5 w-3.5" />
                {savingCollectionOrder ? 'Saving Order...' : 'Save Collection Order'}
              </button>
            )}
            <button
              type="button"
              onClick={openCreateModal}
              className="px-5 py-2.5 rounded-xl bg-[#4A453D] hover:bg-[#38342E] text-[#FAF7F2] font-semibold text-xs shadow-md transition-all flex items-center gap-2 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              {scopeFilter === 'astrology' ? 'New Cosmic Library Folder' : 'New Placement Library'}
            </button>
          </div>
        </div>

        {scopeFilter === 'astrology' && (
          <div className="rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/10 px-4 py-3 text-xs text-[#5C5449]">
            <strong className="text-[#3D3830]">Cosmic Library</strong> folders power the seeker-facing{' '}
            <strong className="text-[#3D3830]">Cosmic Library</strong> tab separately from chart-matched Placements. Use{' '}
            <strong className="text-[#3D3830]">Cosmic Library (Root)</strong> for general videos without a named subfolder, or organize custom folders by theme and display order.
          </div>
        )}

        {viewMode === 'list' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2 border-t border-[#3D3830]/10">
            <div>
              <label className="block text-[11px] font-semibold text-[#8B8275] mb-1">
                {scopeFilter === 'astrology' ? 'Search Cosmic Library' : 'Search Placements'}
              </label>
              <div className="relative">
                <Search className="absolute left-3.5 top-3 h-3.5 w-3.5 text-[#8B8275]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
                  placeholder={scopeFilter === 'astrology' ? 'Search titles, themes, slugs...' : 'Search titles or slugs...'}
                  className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] pl-9 pr-4 py-2 text-xs text-[#3D3830] focus:outline-none"
                />
              </div>
            </div>
            {scopeFilter === 'placement' ? (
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
            ) : (
              <div>
                <label className="block text-[11px] font-semibold text-[#8B8275] mb-1">Theme / Group</label>
                <CustomSelect
                  value={themeFilter}
                  onChange={(v) => { setThemeFilter(v); setPage(1); }}
                  options={[
                    { value: '', label: 'All Themes' },
                    ...knownThemeGroups.map((t) => ({ value: t, label: t })),
                  ]}
                />
              </div>
            )}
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
              <label className="block text-[11px] font-semibold text-[#8B8275] mb-1">Population</label>
              <CustomSelect
                value={populatedOnly}
                onChange={(v) => { setPopulatedOnly(v); setPage(1); }}
                options={[
                  { value: 'all', label: scopeFilter === 'astrology' ? 'All Folders' : 'All Libraries' },
                  { value: 'populated', label: 'Populated Only (>0 Videos)' },
                  { value: 'empty', label: 'Empty Only (0 Videos)' },
                ]}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#8B8275] mb-1">Sort</label>
              <CustomSelect
                value={sortBy}
                onChange={(v) => {
                  setSortBy(v as any);
                  setPage(1);
                }}
                options={[
                  { value: 'default', label: 'Default Order' },
                  { value: 'most_videos', label: 'Most Videos' },
                  { value: 'pending_desc', label: 'Pending Videos (High → Low)' },
                  { value: 'empty_first', label: 'Zero Videos (Empty First)' },
                  { value: 'approved_desc', label: 'Approved Videos (High → Low)' },
                ]}
              />
            </div>
          </div>
        )}
      </div>

      {/* View Content */}
      {viewMode === 'list' ? (
        <div className="space-y-4">
          {/* Directory Toolbar: Count, Select All, Grid/List Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-2 text-xs text-[#8B8275]">
            <div className="flex items-center gap-3">
              <span>
                Showing page {page} of {Math.max(1, Math.ceil(total / (scopeFilter === 'astrology' ? 200 : limit)))} ({total} matching{' '}
                {scopeFilter === 'astrology' ? 'folders' : 'libraries'})
              </span>
              {libraries.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const visibleIds = libraries.map((l) => String(l.id)).filter(Boolean);
                    const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedLibraryIds.includes(id));
                    if (allSelected) {
                      setSelectedLibraryIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
                    } else {
                      setSelectedLibraryIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F1ECE3] hover:bg-[#EAE3D7] text-[#3D3830] font-semibold transition-colors cursor-pointer"
                >
                  {libraries.length > 0 && libraries.every((l) => selectedLibraryIds.includes(String(l.id))) ? (
                    <CheckSquare className="h-3.5 w-3.5 text-[#2D6A4F]" />
                  ) : (
                    <Square className="h-3.5 w-3.5 text-[#8B8275]" />
                  )}
                  <span>
                    {libraries.length > 0 && libraries.every((l) => selectedLibraryIds.includes(String(l.id)))
                      ? 'Deselect Page'
                      : 'Select Page'}
                  </span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-1 bg-[#EAE3D7]/80 p-1 rounded-xl border border-[#3D3830]/10">
              <button
                type="button"
                onClick={() => setCardLayout('grid')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer ${
                  cardLayout === 'grid'
                    ? 'bg-[#FDFBF7] text-[#3D3830] shadow-xs'
                    : 'text-[#5C5449] hover:text-[#3D3830]'
                }`}
                title="Grid View"
              >
                <LayoutGrid className="h-3.5 w-3.5" /> Grid
              </button>
              <button
                type="button"
                onClick={() => setCardLayout('list')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer ${
                  cardLayout === 'list'
                    ? 'bg-[#FDFBF7] text-[#3D3830] shadow-xs'
                    : 'text-[#5C5449] hover:text-[#3D3830]'
                }`}
                title="List View"
              >
                <List className="h-3.5 w-3.5" /> List
              </button>
            </div>
          </div>

          {/* Warm Obsidian Bulk Action Bar */}
          {selectedLibraryIds.length > 0 && (
            <div className="rounded-2xl bg-[#25221E] text-[#F4EFE6] px-4 py-3 shadow-lg border border-[#B8965A]/30 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs font-semibold flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-md bg-[#B8965A]/20 text-[#B8965A] font-mono">
                  {selectedLibraryIds.length}
                </span>
                <span>selected folder{selectedLibraryIds.length === 1 ? '' : 's'}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={bulkActionRunning}
                  onClick={() => void handleBulkLibraryAction('approve_pending')}
                  className="px-3 py-1.5 rounded-xl bg-[#2D6A4F] hover:bg-[#23533D] text-[#FAF7F2] text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Approve All Pending Videos</span>
                </button>
                <button
                  type="button"
                  disabled={bulkActionRunning}
                  onClick={() => void handleBulkLibraryAction('set_active')}
                  className="px-3 py-1.5 rounded-xl bg-[#3D3830] hover:bg-[#4A453D] text-[#F4EFE6] text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>Set Active</span>
                </button>
                <button
                  type="button"
                  disabled={bulkActionRunning}
                  onClick={() => void handleBulkLibraryAction('set_hidden')}
                  className="px-3 py-1.5 rounded-xl bg-[#3D3830] hover:bg-[#4A453D] text-[#F4EFE6] text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  <EyeOff className="h-3.5 w-3.5" />
                  <span>Set Hidden</span>
                </button>
                <button
                  type="button"
                  disabled={bulkActionRunning}
                  onClick={() => setSelectedLibraryIds([])}
                  className="px-2.5 py-1.5 rounded-xl text-[#8B8275] hover:text-[#F4EFE6] text-xs font-semibold cursor-pointer"
                >
                  Clear
                </button>
              </div>
            </div>
          )}

          {loading ? (
            <div className="py-20 text-center text-[#8B8275] text-xs">Loading libraries...</div>
          ) : libraries.length === 0 ? (
            <div className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/15 py-20 text-center text-[#8B8275] text-xs">
              {scopeFilter === 'astrology'
                ? 'No Cosmic Library folders match these filters yet. Click "New Cosmic Library Folder" to create one.'
                : 'No libraries found. Click "Sync Master Taxonomy" above if the database has not been seeded yet.'}
            </div>
          ) : cardLayout === 'grid' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {libraries.map((l, idx) => {
                const isSelected = selectedLibraryIds.includes(String(l.id));
                const isRoot = l.slug === 'cosmic-library-root';
                return (
                  <div
                    key={l.id}
                    onClick={() => void handleOpenLibrary(l)}
                    className={`rounded-3xl bg-[#FDFBF7] border p-5 shadow-sm hover:border-[#B8965A] transition-all cursor-pointer flex flex-col justify-between gap-4 group ${
                      isSelected ? 'border-[#B8965A] ring-1 ring-[#B8965A]/40' : 'border-[#3D3830]/15'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onClick={(e) => e.stopPropagation()}
                            onChange={() => toggleLibrarySelection(String(l.id))}
                            aria-label={`Select ${l.title}`}
                            className="h-4 w-4 rounded border-[#3D3830]/30 shrink-0 cursor-pointer accent-[#4A453D]"
                          />
                          <span
                            className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase truncate ${
                              isRoot
                                ? 'bg-[#B8965A]/20 text-[#8B6528]'
                                : 'bg-[#F1ECE3] text-[#5C5449]'
                            }`}
                          >
                            {isRoot
                              ? 'Cosmic Library (Root)'
                              : l.collection_scope === 'astrology'
                              ? l.theme_group || 'General Cosmic Library'
                              : l.category}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {l.is_active === false && (
                            <span className="text-[10px] font-bold uppercase text-[#A94438]">Hidden</span>
                          )}
                          <span className="text-[11px] font-mono text-[#8B8275]">
                            #{l.sort_order ?? 1000}
                          </span>
                        </div>
                      </div>

                      <h4 className="text-sm font-bold text-[#3D3830] group-hover:text-[#B8965A] transition-colors">
                        {l.title}
                      </h4>
                      <p className="text-xs text-[#5C5449] line-clamp-2">
                        {l.cover_accent ? `${l.cover_accent} — ${l.subtitle}` : l.subtitle}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[#3D3830]/10 flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-bold text-[#2D6A4F]">{l.approved_videos_count || 0} approved</span>
                        {l.pending_videos_count > 0 && (
                          <span className="font-bold text-[#B8965A]">({l.pending_videos_count} pending)</span>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {scopeFilter === 'astrology' &&
                          sortBy === 'default' &&
                          !searchQuery &&
                          !themeFilter &&
                          populatedOnly === 'all' &&
                          total <= libraries.length && (
                            <>
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleMoveCollection(idx, -1);
                                }}
                                className="p-1.5 rounded-lg border border-[#3D3830]/12 bg-[#FAF7F2] hover:bg-[#F1ECE3] text-[#5C5449] disabled:opacity-35 cursor-pointer"
                                title="Move collection up"
                              >
                                <ArrowUp className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === libraries.length - 1}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleMoveCollection(idx, 1);
                                }}
                                className="p-1.5 rounded-lg border border-[#3D3830]/12 bg-[#FAF7F2] hover:bg-[#F1ECE3] text-[#5C5449] disabled:opacity-35 cursor-pointer"
                                title="Move collection down"
                              >
                                <ArrowDown className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}
                        <ChevronRight className="h-4 w-4 text-[#8B8275] group-hover:translate-x-1 transition-transform" />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/15 divide-y divide-[#3D3830]/10 overflow-hidden shadow-sm">
              {libraries.map((l, idx) => {
                const isSelected = selectedLibraryIds.includes(String(l.id));
                const isRoot = l.slug === 'cosmic-library-root';
                return (
                  <div
                    key={l.id}
                    onClick={() => void handleOpenLibrary(l)}
                    className={`px-4 py-3.5 hover:bg-[#FAF7F2] transition-colors cursor-pointer flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 ${
                      isSelected ? 'bg-[#B8965A]/8' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onClick={(e) => e.stopPropagation()}
                        onChange={() => toggleLibrarySelection(String(l.id))}
                        aria-label={`Select ${l.title}`}
                        className="h-4 w-4 rounded border-[#3D3830]/30 shrink-0 cursor-pointer accent-[#4A453D]"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-[#3D3830] truncate">{l.title}</span>
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase shrink-0 ${
                              isRoot
                                ? 'bg-[#B8965A]/20 text-[#8B6528]'
                                : 'bg-[#F1ECE3] text-[#5C5449]'
                            }`}
                          >
                            {isRoot
                              ? 'Cosmic Library (Root)'
                              : l.collection_scope === 'astrology'
                              ? l.theme_group || 'General'
                              : l.category}
                          </span>
                          {l.is_active === false && (
                            <span className="text-[10px] font-bold uppercase text-[#A94438]">Hidden</span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#8B8275] truncate font-mono mt-0.5">
                          {l.slug} · #{l.sort_order ?? 1000}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0 text-xs">
                      <div className="text-right">
                        <span className="font-bold text-[#2D6A4F]">{l.approved_videos_count || 0} approved</span>
                        {l.pending_videos_count > 0 && (
                          <span className="ml-1.5 font-bold text-[#B8965A]">
                            ({l.pending_videos_count} pending)
                          </span>
                        )}
                      </div>
                      {scopeFilter === 'astrology' &&
                        sortBy === 'default' &&
                        !searchQuery &&
                        !themeFilter &&
                        populatedOnly === 'all' &&
                        total <= libraries.length && (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleMoveCollection(idx, -1);
                              }}
                              className="p-1.5 rounded-lg border border-[#3D3830]/12 bg-[#FAF7F2] hover:bg-[#F1ECE3] text-[#5C5449] disabled:opacity-35 cursor-pointer"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === libraries.length - 1}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleMoveCollection(idx, 1);
                              }}
                              className="p-1.5 rounded-lg border border-[#3D3830]/12 bg-[#FAF7F2] hover:bg-[#F1ECE3] text-[#5C5449] disabled:opacity-35 cursor-pointer"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      <ChevronRight className="h-4 w-4 text-[#8B8275]" />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {total > (scopeFilter === 'astrology' ? 200 : limit) && (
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
                Page {page} of {Math.ceil(total / (scopeFilter === 'astrology' ? 200 : limit))}
              </span>
              <button
                type="button"
                disabled={page >= Math.ceil(total / (scopeFilter === 'astrology' ? 200 : limit))}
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

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#5C5449] mb-1">Collection Scope</label>
                      <CustomSelect
                        value={editScope}
                        onChange={(v) => setEditScope(v === 'astrology' ? 'astrology' : 'placement')}
                        options={[
                          { value: 'placement', label: 'Placements' },
                          { value: 'astrology', label: 'Cosmic Library' },
                        ]}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#5C5449] mb-1">Theme / Group (Free Text)</label>
                      <input
                        type="text"
                        value={editThemeGroup}
                        onChange={(e) => setEditThemeGroup(e.target.value)}
                        placeholder="e.g. Astrology & Psychology"
                        className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-2 text-xs text-[#3D3830]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#5C5449] mb-1">Display Order</label>
                      <input
                        type="number"
                        value={editSortOrder}
                        onChange={(e) => setEditSortOrder(Number(e.target.value))}
                        className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-2 text-xs font-mono text-[#3D3830]"
                      />
                    </div>
                  </div>

                  {editScope === 'astrology' && (
                    <div className="space-y-2">
                      <div className="flex flex-wrap gap-1.5">
                        {knownThemeGroups.map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => setEditThemeGroup(t)}
                            className={`px-2 py-1 rounded-lg text-[10px] font-semibold border transition-colors cursor-pointer ${
                              editThemeGroup.trim().toLowerCase() === t.toLowerCase()
                                ? 'bg-[#3D3830] text-[#FAF7F2] border-[#3D3830]'
                                : 'bg-[#FDFBF7] text-[#5C5449] border-[#3D3830]/12 hover:bg-[#F1ECE3]'
                            }`}
                          >
                            {t}
                          </button>
                        ))}
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#5C5449] mb-1">Cover Accent / Editorial Tagline</label>
                        <input
                          type="text"
                          value={editCoverAccent}
                          onChange={(e) => setEditCoverAccent(e.target.value)}
                          placeholder="Short editorial framing shown on collection cards..."
                          className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-2 text-xs text-[#3D3830]"
                        />
                      </div>
                    </div>
                  )}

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
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-xs font-bold text-[#3D3830] uppercase tracking-wider">
                    Curated &amp; Linked Videos ({libVideos.length})
                  </h4>
                  <div className="flex flex-wrap items-center gap-2">
                    {activeLib.id && (
                      <>
                        <button
                          type="button"
                          onClick={() => setShowDrawerImporter((prev) => !prev)}
                          className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition-colors cursor-pointer ${
                            showDrawerImporter
                              ? 'bg-[#3D3830] text-[#FAF7F2] border-[#3D3830]'
                              : 'bg-[#F1ECE3] hover:bg-[#EAE3D7] text-[#3D3830] border-[#3D3830]/15'
                          }`}
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>Import from YouTube to This Library</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowRegistryPicker((prev) => !prev)}
                          className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition-colors cursor-pointer ${
                            showRegistryPicker
                              ? 'bg-[#3D3830] text-[#FAF7F2] border-[#3D3830]'
                              : 'bg-[#F1ECE3] hover:bg-[#EAE3D7] text-[#3D3830] border-[#3D3830]/15'
                          }`}
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Add Videos from Registry</span>
                        </button>
                      </>
                    )}

                    {libVideos.length > 0 && activeLib.id && (
                      <>
                        <button
                          type="button"
                          disabled={approvingAll || eligiblePendingCount === 0}
                          onClick={() => void handleApproveAllInLibrary()}
                          className="px-3.5 py-2 rounded-xl bg-[#4A453D] hover:bg-[#38342E] text-[#FAF7F2] text-xs font-semibold flex items-center gap-1.5 disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#B8965A]" />
                          <span>
                            {approvingAll
                              ? 'Approving...'
                              : `Approve All Pending (${eligiblePendingCount})`}
                          </span>
                        </button>

                        <button
                          type="button"
                          disabled={savingOrder}
                          onClick={() => void handleSaveVideoOrder()}
                          className="px-4 py-2 rounded-xl bg-[#2D6A4F] hover:bg-[#23533D] text-white text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Save className="h-3.5 w-3.5" />
                          <span>{savingOrder ? 'Saving Order...' : 'Save Ranking & Notes'}</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Direct YouTube Importer inside Drawer */}
                {showDrawerImporter && activeLib.slug && (
                  <form
                    onSubmit={handleStartDrawerImport}
                    className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#2D6A4F]/25 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold text-[#3D3830]">
                          Direct YouTube Import → {activeLib.title}
                        </div>
                        <div className="text-[11px] text-[#5C5449]">
                          Paste YouTube video, playlist, or channel URLs. New and already-imported videos will link straight into this folder.
                        </div>
                      </div>
                    </div>

                    <textarea
                      rows={3}
                      value={drawerImportUrls}
                      onChange={(e) => setDrawerImportUrls(e.target.value)}
                      placeholder="https://www.youtube.com/watch?v=...&#10;https://www.youtube.com/playlist?list=..."
                      className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] p-3 text-xs font-mono text-[#3D3830]"
                    />

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="w-48">
                        <CustomSelect
                          value={drawerImportTradition}
                          onChange={setDrawerImportTradition}
                          size="xs"
                          options={[
                            { value: 'vedic', label: 'Vedic Sidereal' },
                            { value: 'western', label: 'Western Tropical' },
                            { value: 'shared', label: 'Shared' },
                          ]}
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={drawerImportStarting || !drawerImportUrls.trim()}
                        className="px-4 py-2 rounded-xl bg-[#4A453D] hover:bg-[#38342E] text-[#FAF7F2] text-xs font-semibold flex items-center gap-1.5 disabled:opacity-45 cursor-pointer"
                      >
                        {drawerImportStarting ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Download className="h-3.5 w-3.5" />
                        )}
                        <span>{drawerImportStarting ? 'Starting...' : 'Import to This Library'}</span>
                      </button>
                    </div>

                    {drawerImportJob && (
                      <div className="rounded-xl bg-[#FDFBF7] border border-[#3D3830]/12 px-3 py-2 text-[11px] text-[#5C5449] flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-[#3D3830] flex items-center gap-1.5">
                          {(drawerImportJob.status === 'running' || drawerImportJob.status === 'pending') && (
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#B8965A]" />
                          )}
                          Status: <span className="uppercase">{drawerImportJob.status}</span>
                        </span>
                        <span className="font-mono">
                          Discovered {drawerImportJob.discovered_count ?? 0} · Added {drawerImportJob.newly_added_count ?? 0} · Existing/Skipped {drawerImportJob.duplicates_skipped ?? 0}
                        </span>
                      </div>
                    )}
                  </form>
                )}

                {/* Inline Registry Video Picker */}
                {showRegistryPicker && activeLib.id && (
                  <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#B8965A]/35 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold text-[#3D3830]">
                          Search &amp; Link Existing Registry Videos
                        </div>
                        <div className="text-[11px] text-[#5C5449]">
                          Links videos via canonical video IDs — never duplicates rows in the video registry.
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={linkingVideos || selectedRegistryIds.length === 0}
                        onClick={() => void handleLinkSelectedRegistryVideos()}
                        className="px-4 py-2 rounded-xl bg-[#2D6A4F] hover:bg-[#23533D] text-white text-xs font-semibold flex items-center gap-1.5 disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>
                          {linkingVideos
                            ? 'Linking...'
                            : `Add Selected to Collection (${selectedRegistryIds.length})`}
                        </span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div className="sm:col-span-2 relative">
                        <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[#8B8275]" />
                        <input
                          type="text"
                          value={registrySearch}
                          onChange={(e) => {
                            setRegistrySearch(e.target.value);
                            setRegistryPage(1);
                          }}
                          placeholder="Search video titles or YouTube IDs..."
                          className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] pl-9 pr-3 py-2 text-xs text-[#3D3830]"
                        />
                      </div>
                      <CustomSelect
                        value={registryStatusFilter}
                        onChange={(val) => {
                          setRegistryStatusFilter(val);
                          setRegistryPage(1);
                        }}
                        options={[
                          { value: '', label: 'All Statuses' },
                          { value: 'approved', label: 'Approved Only' },
                          { value: 'classified', label: 'Classified' },
                          { value: 'needs_review', label: 'Needs Review' },
                        ]}
                      />
                    </div>

                    <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
                      {loadingRegistry ? (
                        <div className="py-5 text-center text-xs text-[#8B8275]">Searching central registry...</div>
                      ) : registryResults.length === 0 ? (
                        <div className="py-5 text-center text-xs text-[#8B8275]">No matching videos found in registry.</div>
                      ) : (
                        registryResults.map((rv) => {
                          const alreadyLinked = libVideos.some((lv) => lv.video_id === rv.id);
                          const isChecked = selectedRegistryIds.includes(rv.id);
                          return (
                            <label
                              key={rv.id}
                              className={`flex items-center gap-3 p-2.5 rounded-xl border text-xs transition-colors ${
                                alreadyLinked
                                  ? 'bg-[#F1ECE3]/60 border-[#3D3830]/10 opacity-65 cursor-not-allowed'
                                  : isChecked
                                  ? 'bg-[#FDFBF7] border-[#B8965A] cursor-pointer'
                                  : 'bg-[#FDFBF7] border-[#3D3830]/10 hover:border-[#3D3830]/25 cursor-pointer'
                              }`}
                            >
                              <input
                                type="checkbox"
                                disabled={alreadyLinked}
                                checked={alreadyLinked || isChecked}
                                onChange={() => {
                                  if (alreadyLinked) return;
                                  setSelectedRegistryIds((prev) =>
                                    prev.includes(rv.id)
                                      ? prev.filter((id) => id !== rv.id)
                                      : [...prev, rv.id]
                                  );
                                }}
                                className="h-4 w-4 rounded border-[#3D3830]/30 shrink-0"
                              />
                              <div className="min-w-0 flex-1">
                                <div className="font-semibold text-[#3D3830] truncate">{rv.title}</div>
                                <div className="text-[10px] text-[#8B8275] flex items-center gap-2">
                                  <span className="uppercase font-bold">{rv.publication_status}</span>
                                  <span>{rv.channel_title || 'YouTube'}</span>
                                  {alreadyLinked && (
                                    <span className="font-bold text-[#2D6A4F]">Already linked</span>
                                  )}
                                </div>
                              </div>
                            </label>
                          );
                        })
                      )}
                    </div>

                    {registryTotal > 25 && (
                      <div className="flex items-center justify-between pt-2 border-t border-[#3D3830]/10 text-[11px] text-[#5C5449]">
                        <span>
                          Page {registryPage} of {Math.ceil(registryTotal / 25)} ({registryTotal} videos)
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={registryPage <= 1 || loadingRegistry}
                            onClick={() => setRegistryPage((p) => Math.max(1, p - 1))}
                            className="px-2.5 py-1 rounded-lg bg-[#FDFBF7] border border-[#3D3830]/15 text-[#3D3830] font-semibold disabled:opacity-40 cursor-pointer"
                          >
                            Prev
                          </button>
                          <button
                            type="button"
                            disabled={registryPage >= Math.ceil(registryTotal / 25) || loadingRegistry}
                            onClick={() => setRegistryPage((p) => p + 1)}
                            className="px-2.5 py-1 rounded-lg bg-[#FDFBF7] border border-[#3D3830]/15 text-[#3D3830] font-semibold disabled:opacity-40 cursor-pointer"
                          >
                            Next
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {loadingDrawer ? (
                  <div className="py-8 text-center text-xs text-[#8B8275]">Loading library videos...</div>
                ) : libVideos.length === 0 ? (
                  <div className="p-6 rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/10 text-center text-xs text-[#8B8275]">
                    No videos linked to this library yet.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {libVideos.map((lv: any, idx: number) => {
                      const kv = lv.knowledge_videos || {};
                      const ytId = kv.youtube_video_id || '';
                      const thumbUrl =
                        kv.thumbnail_url ||
                        (ytId ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg` : '');
                      const durationLabel = formatDurationShort(kv.duration_sec);
                      const pubStatus = String(kv.publication_status || 'unknown');
                      const isRowUpdating = updatingVideoId === lv.video_id;

                      return (
                        <div
                          key={lv.video_id || idx}
                          className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/10 space-y-2.5 text-xs"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                            <div className="flex items-start gap-3 min-w-0 flex-1">
                              {/* 16:9 Thumbnail + Duration Badge + Inline Preview Trigger */}
                              <button
                                type="button"
                                disabled={!ytId}
                                onClick={() => {
                                  if (!ytId) return;
                                  setPreviewVideo({
                                    youtubeVideoId: ytId,
                                    title: kv.title || lv.video_id,
                                    channelTitle: kv.channel_title,
                                  });
                                }}
                                className="relative w-32 aspect-video rounded-xl overflow-hidden bg-[#25221E] shrink-0 group border border-[#3D3830]/15 cursor-pointer disabled:cursor-default"
                                title={ytId ? 'Watch inline preview' : 'No YouTube ID'}
                              >
                                {thumbUrl ? (
                                  <img
                                    src={thumbUrl}
                                    alt={kv.title || 'Video thumbnail'}
                                    className="w-full h-full object-cover"
                                    loading="lazy"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center text-[#8B8275]">
                                    <Video className="h-5 w-5" />
                                  </div>
                                )}
                                {ytId && (
                                  <div className="absolute inset-0 bg-[#25221E]/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                    <span className="w-7 h-7 rounded-full bg-[#FAF7F2]/90 text-[#25221E] flex items-center justify-center shadow">
                                      <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
                                    </span>
                                  </div>
                                )}
                                {durationLabel && (
                                  <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-[#25221E]/85 text-[#FAF7F2] font-mono text-[10px] font-semibold">
                                    {durationLabel}
                                  </span>
                                )}
                              </button>

                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex items-start gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (!ytId) return;
                                      setPreviewVideo({
                                        youtubeVideoId: ytId,
                                        title: kv.title || lv.video_id,
                                        channelTitle: kv.channel_title,
                                      });
                                    }}
                                    className="font-bold text-[#3D3830] hover:text-[#B8965A] text-left leading-snug line-clamp-2 cursor-pointer"
                                  >
                                    {kv.title || lv.video_id}
                                  </button>
                                  {ytId && (
                                    <a
                                      href={`https://www.youtube.com/watch?v=${ytId}`}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="text-[#8B8275] hover:text-[#3D3830] shrink-0 mt-0.5"
                                      title="Open on YouTube"
                                    >
                                      <ExternalLink className="h-3.5 w-3.5" />
                                    </a>
                                  )}
                                </div>

                                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#8B8275]">
                                  <span
                                    className={`px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase ${getPublicationBadgeStyle(
                                      pubStatus
                                    )}`}
                                  >
                                    {pubStatus}
                                  </span>
                                  {kv.channel_title && (
                                    <span className="font-medium text-[#5C5449]">{kv.channel_title}</span>
                                  )}
                                  {ytId && (
                                    <span className="font-mono text-[10px] text-[#8B8275]">
                                      · {ytId}
                                    </span>
                                  )}
                                  <span className="text-[10px]">· {lv.teaching_scope}</span>
                                </div>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                              {pubStatus !== 'approved' && pubStatus !== 'unavailable' && (
                                <button
                                  type="button"
                                  disabled={isRowUpdating}
                                  onClick={() =>
                                    void handleUpdateVideoStatus(lv.video_id, 'approved', kv.title)
                                  }
                                  className="px-2.5 py-1 rounded-lg bg-[#2D6A4F] hover:bg-[#23533D] text-[#FAF7F2] text-[10px] font-bold flex items-center gap-1 disabled:opacity-50 cursor-pointer"
                                  title="Approve video immediately"
                                >
                                  <CheckCircle2 className="h-3 w-3" />
                                  <span>Approve</span>
                                </button>
                              )}

                              {pubStatus !== 'excluded' && pubStatus !== 'unavailable' && (
                                <button
                                  type="button"
                                  disabled={isRowUpdating}
                                  onClick={() =>
                                    void handleUpdateVideoStatus(lv.video_id, 'excluded', kv.title)
                                  }
                                  className="px-2.5 py-1 rounded-lg bg-[#A94438]/12 hover:bg-[#A94438]/20 text-[#A94438] border border-[#A94438]/25 text-[10px] font-bold flex items-center gap-1 disabled:opacity-50 cursor-pointer"
                                  title="Exclude video from Knowledge Library"
                                >
                                  <Ban className="h-3 w-3" />
                                  <span>Exclude</span>
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() =>
                                  setLibVideos((prev) =>
                                    prev.map((item, i) =>
                                      i === idx ? { ...item, is_recommended_start: !item.is_recommended_start } : item
                                    )
                                  )
                                }
                                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 border cursor-pointer ${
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
                                className="p-1.5 rounded-lg bg-[#FDFBF7] border border-[#3D3830]/15 disabled:opacity-40 cursor-pointer"
                                title="Move Up"
                              >
                                <ArrowUp className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === libVideos.length - 1}
                                onClick={() => handleMoveVideo(idx, 1)}
                                className="p-1.5 rounded-lg bg-[#FDFBF7] border border-[#3D3830]/15 disabled:opacity-40 cursor-pointer"
                                title="Move Down"
                              >
                                <ArrowDown className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  void handleRemoveVideoFromLibrary(lv.video_id, kv.title)
                                }
                                className="p-1.5 rounded-lg bg-[#A94438]/10 hover:bg-[#A94438]/20 text-[#A94438] border border-[#A94438]/25 transition-colors cursor-pointer"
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
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Inline YouTube Embed Preview Modal */}
      {previewVideo && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#25221E]/75 backdrop-blur-sm p-4"
          onClick={() => setPreviewVideo(null)}
        >
          <div
            className="w-full max-w-3xl rounded-3xl bg-[#25221E] border border-[#B8965A]/30 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 flex items-center justify-between gap-3 border-b border-[#F4EFE6]/10">
              <div className="min-w-0">
                <h4 className="text-sm font-bold text-[#F4EFE6] truncate">{previewVideo.title}</h4>
                <p className="text-[11px] text-[#8B8275] truncate">
                  {previewVideo.channelTitle ? `${previewVideo.channelTitle} · ` : ''}
                  {previewVideo.youtubeVideoId}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={`https://www.youtube.com/watch?v=${previewVideo.youtubeVideoId}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 rounded-xl bg-[#3D3830] hover:bg-[#4A453D] text-[#F4EFE6] text-xs font-semibold flex items-center gap-1.5"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>YouTube</span>
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewVideo(null)}
                  className="p-2 rounded-xl hover:bg-[#F4EFE6]/10 text-[#F4EFE6] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="aspect-video bg-[#25221E]">
              <iframe
                src={`https://www.youtube.com/embed/${encodeURIComponent(previewVideo.youtubeVideoId)}?autoplay=1&rel=0`}
                title={previewVideo.title}
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      )}

      {/* New Custom Library / Astrology Collection Modal */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#3D3830]/40 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/15 shadow-2xl p-6 space-y-4 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-[#3D3830]">
                {newScope === 'astrology' ? 'Create Cosmic Library Folder' : 'Create Placement Library'}
              </h3>
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="p-1.5 rounded-lg text-[#8B8275] hover:text-[#3D3830]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateCustomLibrary} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#5C5449] mb-1">Collection Scope</label>
                  <CustomSelect
                    value={newScope}
                    onChange={(v) => setNewScope(v === 'astrology' ? 'astrology' : 'placement')}
                    options={[
                      { value: 'astrology', label: 'Cosmic Library' },
                      { value: 'placement', label: 'Placements' },
                    ]}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5C5449] mb-1">Display Order</label>
                  <input
                    type="number"
                    value={newSortOrder}
                    onChange={(e) => setNewSortOrder(Number(e.target.value))}
                    className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2.5 text-xs font-mono text-[#3D3830]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#5C5449] mb-1">Title</label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => {
                    const val = e.target.value;
                    setNewTitle(val);
                    if (!slugTouched) {
                      const prefix = newScope === 'astrology' ? 'astrology-' : '';
                      setNewSlug(val ? `${prefix}${slugify(val)}` : '');
                    }
                  }}
                  placeholder={newScope === 'astrology' ? 'e.g. Beauty, Venus & Visual Charm' : 'Custom Topic Title'}
                  className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2.5 text-xs text-[#3D3830]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#5C5449] mb-1">Slug</label>
                <input
                  type="text"
                  value={newSlug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setNewSlug(e.target.value);
                  }}
                  placeholder={newScope === 'astrology' ? 'astrology-beauty-venus-charm' : 'custom-topic-slug'}
                  className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2.5 text-xs font-mono text-[#3D3830]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#5C5449] mb-1">Subtitle</label>
                <input
                  type="text"
                  value={newSubtitle}
                  onChange={(e) => setNewSubtitle(e.target.value)}
                  placeholder="Brief editorial description..."
                  className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2.5 text-xs text-[#3D3830]"
                />
              </div>

              {newScope === 'astrology' && (
                <div className="space-y-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-[#5C5449] mb-1">
                      Theme / Group Label (Free Text)
                    </label>
                    <input
                      type="text"
                      value={newThemeGroup}
                      onChange={(e) => setNewThemeGroup(e.target.value)}
                      placeholder="e.g. Astrology & Psychology, Beauty & Archetypes"
                      className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2.5 text-xs text-[#3D3830]"
                    />
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {knownThemeGroups.map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setNewThemeGroup(t)}
                          className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold border transition-colors cursor-pointer ${
                            newThemeGroup.trim().toLowerCase() === t.toLowerCase()
                              ? 'bg-[#3D3830] text-[#FAF7F2] border-[#3D3830]'
                              : 'bg-[#FAF7F2] text-[#5C5449] border-[#3D3830]/12 hover:bg-[#F1ECE3]'
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#5C5449] mb-1">
                      Cover Accent / Subtitle Hook (Optional)
                    </label>
                    <input
                      type="text"
                      value={newCoverAccent}
                      onChange={(e) => setNewCoverAccent(e.target.value)}
                      placeholder="Short editorial hook shown on discovery cards..."
                      className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2.5 text-xs text-[#3D3830]"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                {newScope === 'placement' && (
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
                )}
                <div className={newScope === 'astrology' ? 'col-span-2' : ''}>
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
                  {newScope === 'astrology' ? 'Create Collection' : 'Create Library'}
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
