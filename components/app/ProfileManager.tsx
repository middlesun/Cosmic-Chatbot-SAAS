import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Plus,
  Search,
  Trash2,
  Loader2,
  ArrowLeft,
  AlertCircle,
  MapPin,
  Pencil,
  UserCheck,
  Star,
  MessageSquare,
  MessageSquarePlus,
  X,
  Check,
  ArrowRight,
  Compass,
  FileDown,
  Lock,
  Clock,
  Sparkles,
} from 'lucide-react';
import { useAuth } from './AuthContext';
import { useActiveProfile } from './ActiveProfileContext';
import ChartViewer, {
  type CompiledChartJson,
  type DailyTransitsPayload,
  type NatalTruthDossierClient,
  type VedicTabId,
} from './ChartViewer';
import { BirthChartForm } from './BirthChartModal';
import ChartActivationShowcase from './ChartActivationShowcase';
import CustomDatePicker from './CustomDatePicker';
import CustomSelect from './CustomSelect';
import LifeContextModal from './LifeContextModal';
import PortableExportModal from './intelligence/PortableExportModal';
import Tooltip from './Tooltip';
import {
  DEFAULT_CHART_ACTIVATION_CREDITS,
  DEFAULT_SAVED_CHART_LIMIT,
  type ChartCommercialStatus,
  type ChartPreparationStatus,
} from '../../lib/chartEntitlements';
import { formatFixedUsd } from '../../lib/currency';
import type { LifeContextData, PlaceSuggestion } from './chatTypes';
import type { CouncilAnalystNote, DeepProfileData } from '../../lib/lifeContextSchema';
import {
  PREVIEW_CHART_JSON,
  PREVIEW_DAILY_TRANSITS,
  PREVIEW_PROFILES,
} from './previewFixtures';

interface ProfileSummary {
  id: string;
  name: string;
  short_name?: string | null;
  is_default?: boolean;
  is_starred?: boolean;
  tags?: string[];
  birth_date: string;
  birth_time: string;
  birth_city: string;
  birth_state: string | null;
  birth_country: string;
  current_city?: string | null;
  current_state?: string | null;
  current_country?: string | null;
  current_timezone_offset?: number | null;
  gender: string | null;
  relationship: string | null;
  birth_chart_pdf_url: string | null;
  is_activated: boolean;
  activated_at: string | null;
  commercial_status?: ChartCommercialStatus;
  preparation_status?: ChartPreparationStatus;
  can_edit_birth_details?: boolean;
  created_at?: string;
  council_thread_count?: number;
  latest_council_conv_id?: string | null;
  chart_json?: CompiledChartJson | null;
  life_context_json?: LifeContextData | null;
  life_context_completeness?: number;
  deep_profile_json?: DeepProfileData | null;
  analyst_notes_json?: CouncilAnalystNote[] | null;
  natal_dossier_version?: number;
  natal_truth_dossier_json?: NatalTruthDossierClient | null;
}

type SortMode = 'newest' | 'oldest' | 'favourites' | 'tags';

const PRESET_PROFILE_TAGS = ['Family', 'Loved ones', 'Friends', 'Clients', 'Others'] as const;

const SORT_OPTIONS: Array<{ value: SortMode; label: string }> = [
  { value: 'newest', label: 'Sort: Newest' },
  { value: 'oldest', label: 'Sort: Oldest' },
  { value: 'favourites', label: 'Sort: Favourites' },
  { value: 'tags', label: 'Sort: Tags' },
];

const ProfileManager: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { getAccessToken, refreshUser, isPreviewMode, appUser } = useAuth();
  const { refreshProfiles } = useActiveProfile();
  const [profiles, setProfiles] = useState<ProfileSummary[]>([]);
  const [tierLimit, setTierLimit] = useState(DEFAULT_SAVED_CHART_LIMIT);
  const [activationCostCredits, setActivationCostCredits] = useState(DEFAULT_CHART_ACTIVATION_CREDITS);
  const [creditsBalance, setCreditsBalance] = useState<number | undefined>(undefined);
  const [isAdminExempt, setIsAdminExempt] = useState(false);
  const [isUnlimited, setIsUnlimited] = useState(false);
  const [astrologyApiConfigured, setAstrologyApiConfigured] = useState(true);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortMode>('newest');
  const [activeTagFilter, setActiveTagFilter] = useState<string>('all');
  const [error, setError] = useState<string | null>(null);
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 639px)').matches : false
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(max-width: 639px)');
    const update = () => setIsMobileViewport(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  // Create form state
  const [showCreateForm, setShowCreateForm] = useState(false);

  // Chart inspection state
  const [inspectingId, setInspectingId] = useState<string | null>(null);
  const [selectedProfile, setSelectedProfile] = useState<ProfileSummary | null>(null);
  const [selectedDailyTransits, setSelectedDailyTransits] = useState<DailyTransitsPayload | null>(null);
  const [initialChartTab, setInitialChartTab] = useState<VedicTabId>('chart');

  // Edit Modal state
  const [editingProfile, setEditingProfile] = useState<ProfileSummary | null>(null);
  const [editName, setEditName] = useState('');
  const [editShortName, setEditShortName] = useState('');
  const [editBirthDate, setEditBirthDate] = useState('');
  const [editBirthTime, setEditBirthTime] = useState('');
  const [editLocationQuery, setEditLocationQuery] = useState('');
  const [selectedEditLocation, setSelectedEditLocation] = useState<PlaceSuggestion | null>(null);
  const [locationSuggestions, setLocationSuggestions] = useState<PlaceSuggestion[]>([]);
  const [loadingLocationSuggestions, setLoadingLocationSuggestions] = useState(false);
  const [editTags, setEditTags] = useState<string[]>([]);
  const [customTagInput, setCustomTagInput] = useState('');
  const [confirmDeleteInModal, setConfirmDeleteInModal] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [starringId, setStarringId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [lifeContextTarget, setLifeContextTarget] = useState<ProfileSummary | null>(null);
  const [portableExportTarget, setPortableExportTarget] = useState<ProfileSummary | null>(null);
  const [activationTarget, setActivationTarget] = useState<ProfileSummary | null>(null);

  const loadProfiles = useCallback(async () => {
    if (isPreviewMode) {
      setProfiles(
        PREVIEW_PROFILES.map((p) => ({
          id: p.id,
          name: p.name,
          short_name: p.short_name,
          is_default: p.is_default,
          is_starred: true,
          tags: ['Family'],
          birth_date: p.birth_date || '1992-08-14',
          birth_time: '09:15:00',
          birth_city: p.birth_city || 'Mumbai',
          birth_state: null,
          birth_country: p.birth_country || 'India',
          current_city: p.current_city,
          current_state: p.current_state,
          current_country: p.current_country,
          gender: 'male',
          relationship: p.relationship || 'Self',
          birth_chart_pdf_url: null,
          is_activated: true,
          activated_at: '2026-11-01T08:00:00.000Z',
          created_at: '2026-11-01T08:00:00.000Z',
          council_thread_count: 1,
          latest_council_conv_id: 'preview-conv-1',
          life_context_json: p.life_context_json ?? {},
          life_context_completeness: p.life_context_completeness ?? 0,
          natal_dossier_version: p.natal_dossier_version ?? 1,
        }))
      );
      setTierLimit(DEFAULT_SAVED_CHART_LIMIT);
      setActivationCostCredits(DEFAULT_CHART_ACTIVATION_CREDITS);
      setIsUnlimited(false);
      setLoading(false);
      return;
    }

    const token = await getAccessToken();
    if (!token) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/profiles', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to load profiles.');
      } else {
        setProfiles(data.profiles || []);
        setTierLimit(data.tierLimit ?? data.maxProfilesPerAccount ?? DEFAULT_SAVED_CHART_LIMIT);
        if (typeof data.activationCost === 'number') {
          setActivationCostCredits(data.activationCost);
        }
        if (typeof data.creditsBalance === 'number') {
          setCreditsBalance(data.creditsBalance);
        }
        setIsAdminExempt(Boolean(data.isAdminExempt ?? appUser?.is_admin));
        setIsUnlimited(Boolean(data.isUnlimited ?? appUser?.is_admin));
        setAstrologyApiConfigured(Boolean(data.astrologyApiConfigured));
        setError(null);
      }
    } catch {
      setError('Network error loading profiles.');
    } finally {
      setLoading(false);
    }
  }, [getAccessToken, isPreviewMode, appUser?.is_admin]);

  useEffect(() => {
    void loadProfiles();
  }, [loadProfiles]);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setShowCreateForm(true);
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('new');
      setSearchParams(nextParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  // Autocomplete for current location inside Edit Modal
  useEffect(() => {
    if (!editingProfile) {
      setLocationSuggestions([]);
      setLoadingLocationSuggestions(false);
      return;
    }
    const trimmed = editLocationQuery.trim();
    if (
      isPreviewMode ||
      trimmed.length < 2 ||
      (selectedEditLocation && selectedEditLocation.label === trimmed)
    ) {
      setLocationSuggestions([]);
      setLoadingLocationSuggestions(false);
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoadingLocationSuggestions(true);
      try {
        const token = await getAccessToken();
        if (!token) return;
        const res = await fetch(`/api/profiles/places?q=${encodeURIComponent(trimmed)}`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        });
        if (res.ok) {
          const data = await res.json();
          setLocationSuggestions(Array.isArray(data.places) ? data.places : []);
        }
      } catch {
        // Ignore abort/network errors on autocomplete
      } finally {
        setLoadingLocationSuggestions(false);
      }
    }, 300);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [editingProfile, editLocationQuery, selectedEditLocation, isPreviewMode, getAccessToken]);

  const openEditModal = (e: React.MouseEvent, profile: ProfileSummary) => {
    e.stopPropagation();
    setEditingProfile(profile);
    setEditName(profile.name || '');
    setEditShortName(profile.short_name || '');
    setEditBirthDate(profile.birth_date || '');
    setEditBirthTime((profile.birth_time || '').slice(0, 5));
    setEditLocationQuery(
      [profile.current_city, profile.current_state, profile.current_country]
        .filter(Boolean)
        .join(', ')
    );
    setSelectedEditLocation(null);
    setLocationSuggestions([]);
    setEditTags(Array.isArray(profile.tags) ? [...profile.tags] : []);
    setCustomTagInput('');
    setConfirmDeleteInModal(false);
    setEditError(null);
  };

  const closeEditModal = () => {
    setEditingProfile(null);
    setConfirmDeleteInModal(false);
    setEditError(null);
  };

  useEffect(() => {
    if (!editingProfile) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeEditModal();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [editingProfile]);

  const toggleEditTag = (tag: string) => {
    setEditTags((prev) => {
      const exists = prev.some((t) => t.toLowerCase() === tag.toLowerCase());
      if (exists) return prev.filter((t) => t.toLowerCase() !== tag.toLowerCase());
      if (prev.length >= 10) return prev;
      return [...prev, tag];
    });
  };

  const handleAddCustomTag = () => {
    const clean = customTagInput.trim().slice(0, 24);
    if (!clean) return;
    setEditTags((prev) => {
      if (prev.some((t) => t.toLowerCase() === clean.toLowerCase()) || prev.length >= 10) {
        return prev;
      }
      return [...prev, clean];
    });
    setCustomTagInput('');
  };

  const handleToggleStar = async (e: React.MouseEvent, profile: ProfileSummary) => {
    e.stopPropagation();
    const nextVal = !profile.is_starred;
    setProfiles((prev) =>
      prev.map((p) => (p.id === profile.id ? { ...p, is_starred: nextVal } : p))
    );
    if (isPreviewMode) return;

    const token = await getAccessToken();
    if (!token) return;
    setStarringId(profile.id);
    try {
      const res = await fetch(`/api/profiles/${profile.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ is_starred: nextVal }),
      });
      if (!res.ok) {
        setProfiles((prev) =>
          prev.map((p) => (p.id === profile.id ? { ...p, is_starred: !nextVal } : p))
        );
      }
    } catch {
      setProfiles((prev) =>
        prev.map((p) => (p.id === profile.id ? { ...p, is_starred: !nextVal } : p))
      );
    } finally {
      setStarringId(null);
    }
  };

  const handleSaveEditModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProfile) return;

    if (isPreviewMode) {
      setProfiles((prev) =>
        prev.map((p) =>
          p.id === editingProfile.id
            ? {
                ...p,
                name: editName.trim() || p.name,
                short_name: editShortName.trim() || null,
                tags: editTags,
                ...(!p.is_activated
                  ? {
                      birth_date: editBirthDate || p.birth_date,
                      birth_time: editBirthTime ? `${editBirthTime}:00` : p.birth_time,
                    }
                  : {}),
              }
            : p
        )
      );
      closeEditModal();
      return;
    }

    const token = await getAccessToken();
    if (!token) return;
    setSavingEdit(true);
    setEditError(null);

    try {
      const trimmedLoc = editLocationQuery.trim();
      const locationPayload: Record<string, unknown> = selectedEditLocation
        ? {
            current_city: selectedEditLocation.city,
            current_state: selectedEditLocation.state,
            current_country: selectedEditLocation.country,
            current_timezone_offset: selectedEditLocation.timezoneOffset,
          }
        : trimmedLoc
        ? { current_place_query: trimmedLoc }
        : {
            current_city: '',
            current_state: '',
            current_country: '',
            current_timezone_offset: null,
          };

      const res = await fetch(`/api/profiles/${editingProfile.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...(editName.trim() ? { name: editName.trim() } : {}),
          short_name: editShortName.trim(),
          tags: editTags,
          ...locationPayload,
          ...(!editingProfile.is_activated && editBirthDate
            ? { birth_date: editBirthDate }
            : {}),
          ...(!editingProfile.is_activated && editBirthTime
            ? { birth_time: editBirthTime }
            : {}),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setEditError(data.error || 'Could not update profile.');
      } else {
        closeEditModal();
        await loadProfiles();
      }
    } catch {
      setEditError('Network error saving profile changes.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleSetAsDefault = async (profileId: string) => {
    if (isPreviewMode) return;
    const token = await getAccessToken();
    if (!token) return;
    setSavingEdit(true);
    setEditError(null);
    try {
      const res = await fetch(`/api/profiles/${profileId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ is_default: true }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setEditError(data.error || 'Could not update primary profile.');
      } else {
        setEditingProfile((prev) => (prev ? { ...prev, is_default: true } : prev));
        await loadProfiles();
      }
    } catch {
      setEditError('Network error updating primary profile.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteProfile = async (
    profileId: string,
    source: 'card' | 'viewer' | 'modal' = 'card'
  ) => {
    const clearError = () => {
      if (source === 'modal') setEditError(null);
      else setError(null);
    };
    const reportError = (msg: string) => {
      if (source === 'modal') setEditError(msg);
      else setError(msg);
    };

    clearError();
    if (isPreviewMode) {
      setProfiles((prev) => prev.filter((p) => p.id !== profileId));
      setConfirmDeleteId(null);
      setConfirmDeleteInModal(false);
      if (editingProfile?.id === profileId) closeEditModal();
      if (selectedProfile?.id === profileId) {
        setSelectedProfile(null);
        setSelectedDailyTransits(null);
      }
      return;
    }

    const token = await getAccessToken();
    if (!token) {
      reportError('Please sign in again to delete this birth chart.');
      return;
    }

    setDeletingId(profileId);
    if (source === 'modal') setSavingEdit(true);
    try {
      const res = await fetch(`/api/profiles/${encodeURIComponent(profileId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setConfirmDeleteId(null);
        setConfirmDeleteInModal(false);
        if (editingProfile?.id === profileId) closeEditModal();
        if (selectedProfile?.id === profileId) {
          setSelectedProfile(null);
          setSelectedDailyTransits(null);
        }
        await Promise.all([loadProfiles(), refreshProfiles(), refreshUser()]);
      } else {
        const data = await res.json().catch(() => ({}));
        reportError(data.error || 'Failed to delete birth chart.');
      }
    } catch {
      reportError('Failed to delete birth chart. Please try again.');
    } finally {
      setDeletingId(null);
      if (source === 'modal') setSavingEdit(false);
    }
  };

  const handleDeleteFromModal = async (profileId: string) => {
    await handleDeleteProfile(profileId, 'modal');
  };

  const handleInspectChart = async (profileId: string, initialTab: VedicTabId = 'chart') => {
    setInitialChartTab(initialTab);
    if (isPreviewMode) {
      const target = profiles.find((p) => p.id === profileId) || profiles[0];
      if (target) {
        setSelectedDailyTransits(PREVIEW_DAILY_TRANSITS);
        setSelectedProfile({
          ...target,
          chart_json: target.chart_json || PREVIEW_CHART_JSON,
        });
      }
      return;
    }
    const token = await getAccessToken();
    if (!token) return;
    setError(null);
    setInspectingId(profileId);
    try {
      const res = await fetch(`/api/profiles/${profileId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok && data.profile) {
        if (data.entitlementRequired || !data.profile.is_activated) {
          if (typeof data.activationCost === 'number') {
            setActivationCostCredits(data.activationCost);
          }
          if (typeof data.creditsBalance === 'number') {
            setCreditsBalance(data.creditsBalance);
          }
          setIsAdminExempt(Boolean(data.isAdminExempt ?? appUser?.is_admin));
          setActivationTarget(data.profile as ProfileSummary);
          return;
        }
        if (data.profile.chart_json) {
          setSelectedDailyTransits(data.dailyTransits || null);
          setSelectedProfile(data.profile);
        } else {
          setError(
            'This chart is permanently activated and its calculations are still preparing. Please check again shortly—no additional charge applies.'
          );
        }
      } else {
        setError(data.error || 'Could not load chart details.');
      }
    } catch {
      setError('Failed to load chart.');
    } finally {
      setInspectingId(null);
    }
  };

  const availableTags = useMemo(() => {
    const set = new Set<string>();
    for (const p of profiles) {
      for (const t of p.tags || []) {
        set.add(t);
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [profiles]);

  const displayedProfiles = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = profiles.filter((p) => {
      if (activeTagFilter !== 'all') {
        const hasTag = (p.tags || []).some(
          (t) => t.toLowerCase() === activeTagFilter.toLowerCase()
        );
        if (!hasTag) return false;
      }
      if (!q) return true;
      const haystack = `${p.name} ${p.short_name || ''} ${p.birth_city} ${p.relationship || ''} ${(p.tags || []).join(' ')}`.toLowerCase();
      return haystack.includes(q);
    });

    const sorted = [...filtered];
    sorted.sort((a, b) => {
      if (sortBy === 'favourites') {
        const starDiff = (b.is_starred ? 1 : 0) - (a.is_starred ? 1 : 0);
        if (starDiff !== 0) return starDiff;
        const defDiff = (b.is_default ? 1 : 0) - (a.is_default ? 1 : 0);
        if (defDiff !== 0) return defDiff;
      } else if (sortBy === 'tags') {
        const aTag = (a.tags?.[0] || 'zzz').toLowerCase();
        const bTag = (b.tags?.[0] || 'zzz').toLowerCase();
        const tagDiff = aTag.localeCompare(bTag);
        if (tagDiff !== 0) return tagDiff;
      } else if (sortBy === 'oldest') {
        const ta = new Date(a.created_at || a.birth_date).getTime();
        const tb = new Date(b.created_at || b.birth_date).getTime();
        return ta - tb;
      }
      // Default / newest
      const ta = new Date(a.created_at || 0).getTime();
      const tb = new Date(b.created_at || 0).getTime();
      if (tb !== ta) return tb - ta;
      return (b.is_default ? 1 : 0) - (a.is_default ? 1 : 0);
    });
    return sorted;
  }, [profiles, search, activeTagFilter, sortBy]);

  if (selectedProfile?.chart_json) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => {
              setSelectedProfile(null);
              setSelectedDailyTransits(null);
            }}
            className="inline-flex items-center gap-2 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Birth Charts</span>
          </button>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => navigate(`/app/intelligence/${selectedProfile.id}`)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3.5 py-1.5 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
            >
              <Compass className="h-3.5 w-3.5 text-[#8B7355]" />
              <span>Chart Intelligence</span>
            </button>
            <button
              type="button"
              onClick={() => setLifeContextTarget(selectedProfile)}
              className="inline-flex items-center gap-2 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3.5 py-1.5 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
            >
              <span>Life Context</span>
              <span
                className={`font-mono tabular-nums ${
                  (selectedProfile.life_context_completeness ?? 0) >= 80
                    ? 'text-[#2D6A4F]'
                    : 'text-[#8B7355]'
                }`}
              >
                {selectedProfile.life_context_completeness ?? 0}%
              </span>
            </button>
            {confirmDeleteId === selectedProfile.id ? (
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#A94438]/30 bg-[#A94438]/8 px-2.5 py-1">
                <button
                  type="button"
                  disabled={deletingId === selectedProfile.id}
                  onClick={() => void handleDeleteProfile(selectedProfile.id, 'viewer')}
                  className="inline-flex items-center gap-1 rounded-full bg-[#A94438] px-2.5 py-1 text-[11px] font-medium text-[#FAF7F2] hover:opacity-90 disabled:opacity-50 cursor-pointer"
                >
                  {deletingId === selectedProfile.id ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Trash2 className="h-3 w-3" />
                  )}
                  <span>Confirm Delete</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(null)}
                  className="px-1.5 py-1 text-[11px] text-[#5C5449] hover:text-[#3D3830] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDeleteId(selectedProfile.id)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#A94438]/25 bg-[#FDFBF7] px-3.5 py-1.5 text-xs font-medium text-[#A94438] hover:bg-[#A94438]/8 transition-colors cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete</span>
              </button>
            )}
            <span className="text-xs text-[#8B8275] font-mono tabular-nums">
              {selectedProfile.birth_date} · {selectedProfile.birth_time} · {selectedProfile.birth_city}
            </span>
          </div>
        </div>

        {confirmDeleteId === selectedProfile.id && selectedProfile.is_activated && (
          <div className="rounded-2xl border border-[#A94438]/30 bg-[#A94438]/[0.06] px-4 py-3 text-xs text-[#7A3E36]">
            Deleting this activated chart permanently removes its one-time activation entitlement,
            Chart Intelligence snapshots, and associated analyses.
          </div>
        )}

        {error && (
          <div className="rounded-2xl bg-[#A94438]/10 px-4 py-3 text-xs font-medium text-[#A94438]">
            {error}
          </div>
        )}

        <ChartViewer
          chart={selectedProfile.chart_json}
          dailyTransits={selectedDailyTransits}
          initialVedicTab={initialChartTab}
          profileId={selectedProfile.id}
          gender={selectedProfile.gender}
          dossier={selectedProfile.natal_truth_dossier_json ?? null}
          lifeContextCompleteness={selectedProfile.life_context_completeness ?? 0}
          onOpenLifeContext={() => setLifeContextTarget(selectedProfile)}
          onDossierRefreshed={(nextDossier) => {
            setSelectedProfile((prev) =>
              prev ? { ...prev, natal_truth_dossier_json: nextDossier } : prev
            );
          }}
        />

        {lifeContextTarget && (
          <LifeContextModal
            isOpen={Boolean(lifeContextTarget)}
            profileId={lifeContextTarget.id}
            profileName={lifeContextTarget.short_name || lifeContextTarget.name}
            initialContext={lifeContextTarget.life_context_json}
            initialDeepProfile={lifeContextTarget.deep_profile_json}
            initialAnalystNotes={lifeContextTarget.analyst_notes_json}
            getAccessToken={getAccessToken}
            isPreviewMode={isPreviewMode}
            onClose={() => setLifeContextTarget(null)}
            onSaved={(updatedCtx, completeness, extra) => {
              setProfiles((prev) =>
                prev.map((p) =>
                  p.id === lifeContextTarget.id
                    ? {
                        ...p,
                        life_context_json: updatedCtx,
                        life_context_completeness: completeness,
                        ...(extra?.deep_profile_json
                          ? { deep_profile_json: extra.deep_profile_json }
                          : {}),
                        ...(extra?.analyst_notes_json
                          ? { analyst_notes_json: extra.analyst_notes_json }
                          : {}),
                      }
                    : p
                )
              );
              setSelectedProfile((prev) =>
                prev && prev.id === lifeContextTarget.id
                  ? {
                      ...prev,
                      life_context_json: updatedCtx,
                      life_context_completeness: completeness,
                      ...(extra?.deep_profile_json
                        ? { deep_profile_json: extra.deep_profile_json }
                        : {}),
                      ...(extra?.analyst_notes_json
                        ? { analyst_notes_json: extra.analyst_notes_json }
                        : {}),
                    }
                  : prev
              );
            }}
          />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6 pb-6 sm:pb-8">
      {/* Header */}
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 border-b border-[#3D3830]/10 pb-3.5 sm:flex sm:flex-col sm:items-stretch sm:justify-between sm:gap-4 sm:pb-6 md:flex-row md:items-end">
        <div className="contents sm:block">
          <p className="col-span-2 text-xs text-[#8B8275] mb-0.5 sm:mb-1 font-mono tabular-nums">
            {isUnlimited
              ? `${profiles.length} saved charts · Admin (unlimited)`
              : `${profiles.length} of ${tierLimit} charts`}
          </p>
          <h1 className="col-start-1 row-start-2 font-cc-display text-4xl md:text-5xl font-semibold text-[#3D3830] tracking-[-0.025em]">
            Birth Charts
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateForm((v) => !v)}
          disabled={!isUnlimited && profiles.length >= tierLimit}
          className="col-start-2 row-start-2 justify-self-end self-center sm:self-auto min-h-[40px] sm:min-h-[44px] inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-full bg-[#4A453D] px-4 py-2 sm:px-5 sm:py-2.5 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-50 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          <span className="sm:hidden">{showCreateForm ? 'Close' : 'Add'}</span>
          <span className="hidden sm:inline">{showCreateForm ? 'Close Form' : 'Add new profile'}</span>
        </button>
      </div>

      {!isUnlimited && profiles.length >= tierLimit && (
        <div className="rounded-2xl bg-[#F1ECE3] px-4 py-3 border border-[#3D3830]/12 flex items-start gap-2.5 text-xs text-[#5C5449]">
          <AlertCircle className="h-4 w-4 shrink-0 text-[#8B7355] mt-0.5" />
          <span>
            You&apos;ve reached the limit of <strong className="text-[#3D3830]">{tierLimit} saved birth charts</strong>.
            {profiles.length > tierLimit
              ? ` Your existing ${profiles.length} charts remain safe — remove charts until you are below ${tierLimit} before adding a new one.`
              : ' Delete an existing chart below whenever you want to add a different one.'}
          </span>
        </div>
      )}

      {!astrologyApiConfigured && (
        <div className="rounded-2xl bg-[#F1ECE3] p-4 border border-[#3D3830]/15 flex items-start gap-3 text-xs text-[#5C5449]">
          <AlertCircle className="h-4 w-4 shrink-0 text-[#3D3830] mt-0.5" />
          <div>
            <span className="font-semibold text-[#3D3830]">FREE_ASTROLOGY_API_KEY not configured yet.</span>{' '}
            Add your FreeAstrologyAPI key to your server environment variables to enable automated birth chart calculation.
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-2xl bg-[#A94438]/10 px-4 py-3 text-xs font-medium text-[#A94438]">
          {error}
        </div>
      )}

      {/* One-Step Add Birth Details Form */}
      {showCreateForm && (
        <div className="mx-auto w-full max-w-2xl rounded-3xl bg-[#F1ECE3]/85 border border-[#3D3830]/15 p-5 sm:p-7 shadow-[0_24px_60px_-28px_rgba(61,56,48,0.16)] space-y-5">
          <div>
            <h2 className="font-cc-display text-2xl font-semibold tracking-[-0.018em] text-[#3D3830]">
              Add new profile
            </h2>
            <p className="text-xs text-[#5C5449] mt-1">
              Save up to {tierLimit} birth charts for free. Activate any saved chart once for{' '}
              {formatFixedUsd(activationCostCredits)} to unlock full Chart Intelligence, divisional
              charts, timing, and all 21 interactive tools.
            </p>
          </div>
          <BirthChartForm
            getAccessToken={getAccessToken}
            isPreviewMode={isPreviewMode}
            isFirstChart={profiles.length === 0}
            submitLabel="Create Birth Chart"
            onCancel={() => setShowCreateForm(false)}
            onCreated={async () => {
              setShowCreateForm(false);
              await Promise.all([loadProfiles(), refreshProfiles()]);
              await refreshUser();
            }}
          />
        </div>
      )}

      {/* Search, Sort & Tag Filter Bar */}
      {profiles.length > 0 && (
        <div className="space-y-2.5 sm:space-y-3">
          <div className="grid grid-cols-[minmax(0,1fr)_minmax(116px,35%)] items-center gap-2 sm:flex sm:flex-row sm:items-center sm:justify-between sm:gap-3">
            <div className="relative min-w-0 w-full sm:max-w-sm">
              <Search className="pointer-events-none absolute left-3 sm:left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#8B8275]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={isMobileViewport ? 'Search profiles...' : 'Search by name, label, city, or tag...'}
                className="w-full h-[38px] sm:h-auto rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] pl-9 pr-2.5 py-2 sm:pl-10 sm:pr-4 sm:py-2.5 text-xs text-[#3D3830] placeholder:text-[#8B8275] focus:border-[#4A453D] focus:outline-none"
              />
            </div>

            <div className="min-w-0 w-full sm:w-48 shrink-0">
              <CustomSelect
                value={sortBy}
                onChange={(v) => setSortBy(v as SortMode)}
                ariaLabel="Sort profiles"
                size="sm"
                surface="elevated"
                align={isMobileViewport ? 'right' : 'left'}
                minMenuWidth={isMobileViewport ? 168 : 0}
                triggerClassName="h-[38px] sm:h-auto !px-2.5 sm:!px-3 !gap-1 sm:!gap-2"
                options={SORT_OPTIONS}
              />
            </div>
          </div>

          {availableTags.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              <button
                type="button"
                onClick={() => setActiveTagFilter('all')}
                className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTagFilter === 'all'
                    ? 'bg-[#4A453D] text-[#FAF7F2]'
                    : 'bg-[#F1ECE3] text-[#5C5449] hover:text-[#3D3830]'
                }`}
              >
                All Tags
              </button>
              {availableTags.map((tag) => {
                const active = activeTagFilter.toLowerCase() === tag.toLowerCase();
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setActiveTagFilter(active ? 'all' : tag)}
                    className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#4A453D] text-[#FAF7F2]'
                        : 'bg-[#F1ECE3] text-[#5C5449] hover:text-[#3D3830]'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Profile Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[1, 2].map((n) => (
            <div key={n} className="h-44 rounded-3xl bg-[#F1ECE3] animate-pulse" />
          ))}
        </div>
      ) : displayedProfiles.length === 0 ? (
        <div className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/10 p-10 text-center">
          <h2 className="font-cc-display text-2xl font-medium text-[#3D3830]">
            {profiles.length === 0 ? 'No Profiles Yet' : 'No Matching Profiles'}
          </h2>
          <p className="mt-2 text-sm text-[#5C5449] max-w-md mx-auto">
            {profiles.length === 0
              ? 'Add your birth details or a family member’s chart to calculate complete Vedic and Western charts.'
              : 'Try adjusting your search or tag filter.'}
          </p>
          {profiles.length === 0 && (
            <button
              type="button"
              onClick={() => setShowCreateForm(true)}
              className="mt-5 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full bg-[#4A453D] px-6 py-2.5 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Add new profile</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {displayedProfiles.map((profile) => {
            const councilCount = profile.council_thread_count || 0;
            const latestConvId = profile.latest_council_conv_id;
            const currentLoc = [profile.current_city, profile.current_state, profile.current_country]
              .filter(Boolean)
              .join(', ');
            const birthLoc = [profile.birth_city, profile.birth_state, profile.birth_country]
              .filter(Boolean)
              .join(', ');
            const isInspecting = inspectingId === profile.id;
            const prepStatus =
              profile.preparation_status ||
              (profile.is_activated ? 'ready' : 'not_started');

            return (
              <div
                key={profile.id}
                role="button"
                tabIndex={0}
                onClick={() => {
                  if (!profile.is_activated) {
                    setActivationTarget(profile);
                  } else {
                    void handleInspectChart(profile.id);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    if (!profile.is_activated) {
                      setActivationTarget(profile);
                    } else {
                      void handleInspectChart(profile.id);
                    }
                  }
                }}
                className={`group rounded-3xl border p-6 flex flex-col justify-between gap-5 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] ${
                  !profile.is_activated
                    ? 'bg-[#FDFBF7] border-[#B8965A]/30 hover:border-[#B8965A]/60 hover:bg-[#F7F1E5]/35'
                    : profile.is_default
                      ? 'bg-[#F1ECE3]/85 border-[#3D3830]/20 hover:bg-[#EAE3D7]/80 hover:border-[#3D3830]/30'
                      : 'bg-[#FDFBF7] border-[#3D3830]/12 hover:bg-[#F1ECE3]/55 hover:border-[#3D3830]/25'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs text-[#8B8275] mb-1 flex flex-wrap items-center gap-1.5">
                        {profile.is_default && (
                          <span className="font-medium text-[#3D3830]">You ·</span>
                        )}
                        <span>{profile.relationship || 'Profile'}</span>
                        {profile.short_name?.trim() && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#5C5449]">{profile.short_name.trim()}</span>
                          </>
                        )}
                      </p>
                      <h3 className="font-cc-display text-2xl font-medium text-[#3D3830] truncate">
                        {profile.name}
                      </h3>
                    </div>

                    <div
                      className="flex items-center gap-1 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {confirmDeleteId === profile.id ? (
                        <div className="flex items-center gap-1 rounded-full border border-[#A94438]/30 bg-[#A94438]/8 px-1.5 py-1">
                          <button
                            type="button"
                            disabled={deletingId === profile.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleDeleteProfile(profile.id, 'card');
                            }}
                            aria-label={`Confirm delete ${profile.name}`}
                            className="inline-flex items-center gap-1 rounded-full bg-[#A94438] px-2.5 py-1 text-[11px] font-medium text-[#FAF7F2] hover:opacity-90 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                          >
                            {deletingId === profile.id ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              'Delete'
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmDeleteId(null);
                            }}
                            className="px-1.5 py-1 text-[11px] text-[#5C5449] hover:text-[#3D3830] cursor-pointer whitespace-nowrap"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <>
                          <Tooltip content={profile.is_starred ? 'Unstar profile' : 'Star profile'}>
                            <button
                              type="button"
                              disabled={starringId === profile.id}
                              onClick={(e) => void handleToggleStar(e, profile)}
                              aria-label={profile.is_starred ? 'Unstar profile' : 'Star profile'}
                              className={`p-2 rounded-full transition-colors cursor-pointer ${
                                profile.is_starred
                                  ? 'text-[#B8965A] bg-[#B8965A]/12'
                                  : 'text-[#8B8275] hover:text-[#3D3830] hover:bg-[#EAE3D7]/70'
                              }`}
                            >
                              <Star className={`h-4 w-4 ${profile.is_starred ? 'fill-current' : ''}`} />
                            </button>
                          </Tooltip>

                          <Tooltip content="Edit label, location & tags">
                            <button
                              type="button"
                              onClick={(e) => openEditModal(e, profile)}
                              aria-label={`Edit ${profile.name}`}
                              className="p-2 rounded-full text-[#8B8275] hover:text-[#3D3830] hover:bg-[#EAE3D7]/70 transition-colors cursor-pointer"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                          </Tooltip>

                          <Tooltip content="Delete birth chart">
                            <button
                              type="button"
                              disabled={deletingId === profile.id}
                              onClick={(e) => {
                                e.stopPropagation();
                                setError(null);
                                setConfirmDeleteId(profile.id);
                              }}
                              aria-label={`Delete ${profile.name}`}
                              className="p-2 rounded-full text-[#8B8275] hover:text-[#A94438] hover:bg-[#A94438]/10 transition-colors cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </Tooltip>
                        </>
                      )}
                    </div>
                  </div>

                  <p className="mt-2 font-mono tabular-nums text-xs text-[#5C5449]">
                    {profile.birth_date} · {profile.birth_time}
                  </p>
                  <p className="mt-1 text-xs text-[#8B8275] truncate">
                    Born in {birthLoc}
                    {currentLoc ? ` · Lives in ${currentLoc}` : ''}
                  </p>

                  {profile.tags && profile.tags.length > 0 && (
                    <p className="mt-2 text-[11px] text-[#5C5449] truncate">
                      {profile.tags.join(' · ')}
                    </p>
                  )}

                  {/* Commercial Entitlement & Technical Preparation State */}
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px]">
                    {!profile.is_activated ? (
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#8B7355]">
                        <Sparkles className="h-3 w-3 text-[#B8965A]" />
                        <span>
                          Saved · Pending activation (
                          {isAdminExempt
                            ? '$0.00 admin test'
                            : `${formatFixedUsd(activationCostCredits)} one-time`}
                          )
                        </span>
                      </span>
                    ) : prepStatus === 'preparing' ? (
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#8B7355]">
                        <Clock className="h-3 w-3 text-[#B8965A]" />
                        <span>Activated · Preparing calculations</span>
                      </span>
                    ) : prepStatus === 'failed' ? (
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#7A3E36]">
                        <AlertCircle className="h-3 w-3 text-[#7A3E36]" />
                        <span>Activated · Preparation retry needed</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#2D6A4F]">
                        <Check className="h-3 w-3 text-[#2D6A4F]" />
                        <span>Activated · Permanent access</span>
                      </span>
                    )}
                  </div>

                  {confirmDeleteId === profile.id && profile.is_activated && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="mt-3 rounded-xl border border-[#A94438]/30 bg-[#A94438]/[0.06] px-3 py-2 text-[11px] text-[#7A3E36] leading-relaxed"
                    >
                      Deleting this activated chart permanently removes its one-time activation and
                      associated analyses and snapshots.
                    </div>
                  )}

                  {/* Context Calibration Indicator (0-100%) */}
                  <div className="mt-3.5 pt-3 border-t border-[#3D3830]/8">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-[#8B8275]">
                        Context Calibration{' '}
                        <span
                          className={`font-mono tabular-nums font-medium ${
                            (profile.life_context_completeness ?? 0) >= 80
                              ? 'text-[#2D6A4F]'
                              : 'text-[#3D3830]'
                          }`}
                        >
                          {profile.life_context_completeness ?? 0}%
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setLifeContextTarget(profile);
                        }}
                        className="font-medium text-[#8B7355] hover:text-[#3D3830] underline underline-offset-2 cursor-pointer"
                      >
                        {(profile.life_context_completeness ?? 0) >= 80 ? 'Update Context' : 'Calibrate'}
                      </button>
                    </div>
                    <div className="mt-1.5 h-1 w-full rounded-full bg-[#3D3830]/10 overflow-hidden">
                      <div
                        style={{ width: `${profile.life_context_completeness ?? 0}%` }}
                        className={`h-full rounded-full transition-all duration-300 ${
                          (profile.life_context_completeness ?? 0) >= 80
                            ? 'bg-[#2D6A4F]'
                            : 'bg-[#8B7355]'
                        }`}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2.5 pt-3 border-t border-[#3D3830]/10">
                  <div className="flex flex-wrap items-center gap-2">
                    {councilCount > 0 && latestConvId ? (
                      <>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/app/chat/${latestConvId}`);
                          }}
                          className="min-h-[38px] inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-4 py-1.5 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors cursor-pointer"
                        >
                          <MessageSquare className="h-3.5 w-3.5" />
                          <span>Continue Chat</span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/app/chat?pillar=council&profileId=${profile.id}&new=1`);
                          }}
                          className="min-h-[38px] inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/20 bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-medium text-[#3D3830] hover:bg-[#EAE3D7] transition-colors cursor-pointer"
                        >
                          <MessageSquarePlus className="h-3.5 w-3.5 text-[#8B7355]" />
                          <span>Start New Chat</span>
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/app/chat?pillar=council&profileId=${profile.id}&new=1`);
                        }}
                        className="min-h-[38px] inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-4 py-1.5 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors cursor-pointer"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        <span>Chat now</span>
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {profile.is_activated && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPortableExportTarget(profile);
                        }}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#8B7355] hover:text-[#3D3830] transition-colors cursor-pointer"
                      >
                        <FileDown className="h-3.5 w-3.5" />
                        <span>Export (.md)</span>
                      </button>
                    )}
                    {isPreviewMode && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleInspectChart(profile.id, 'vargas');
                        }}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#8B7355] hover:text-[#3D3830] transition-colors cursor-pointer"
                      >
                        <span>All 16 Divisional Charts</span>
                      </button>
                    )}
                    {!profile.is_activated ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActivationTarget(profile);
                        }}
                        className="min-h-[38px] inline-flex items-center gap-1.5 rounded-full bg-gradient-to-b from-[#DFC592] to-[#B8965A] border border-[#DFC592]/70 px-4 py-1.5 text-xs font-bold text-[#25221E] hover:from-[#E7CFA0] hover:to-[#C29F62] transition-colors cursor-pointer"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>Activate My Chart →</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleInspectChart(profile.id);
                        }}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#5C5449] group-hover:text-[#3D3830] hover:text-[#3D3830] transition-colors cursor-pointer"
                      >
                        {isInspecting ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            <span>Opening...</span>
                          </>
                        ) : (
                          <>
                            <span>View chart</span>
                            <ArrowRight className="h-3.5 w-3.5 text-[#8B7355] group-hover:translate-x-0.5 transition-transform" />
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Edit Profile Modal */}
      {editingProfile && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F2229]/45 backdrop-blur-xs p-4"
          onClick={closeEditModal}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-cc-drawer-in w-full max-w-lg rounded-3xl border border-[#3D3830]/15 bg-[#FAF7F2] shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between px-6 py-4 bg-[#F1ECE3] border-b border-[#3D3830]/10">
              <div>
                <h2 className="font-cc-display text-2xl font-medium text-[#3D3830]">
                  Edit {editingProfile.name}
                </h2>
                <p className="text-[11px] text-[#8B8275] font-mono tabular-nums">
                  {editingProfile.birth_date} · {editingProfile.birth_city}
                </p>
              </div>
              <button
                type="button"
                onClick={closeEditModal}
                aria-label="Close edit modal"
                className="p-2 rounded-full text-[#8B8275] hover:text-[#3D3830] hover:bg-[#3D3830]/5 transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditModal} className="p-6 space-y-5 max-h-[80dvh] overflow-y-auto">
              {/* Display Name (always editable for free) */}
              <div>
                <label className="block text-xs font-medium text-[#5C5449] mb-1.5">
                  Display Name
                </label>
                <input
                  type="text"
                  value={editName}
                  maxLength={100}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="Full name"
                  className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3.5 py-2.5 text-sm text-[#3D3830] placeholder:text-[#8B8275] focus:border-[#4A453D] focus:outline-none"
                />
              </div>

              {/* Short Label (always editable for free) */}
              <div>
                <label className="block text-xs font-medium text-[#5C5449] mb-1.5">
                  Short Label
                </label>
                <input
                  type="text"
                  value={editShortName}
                  maxLength={40}
                  onChange={(e) => setEditShortName(e.target.value)}
                  placeholder="e.g. Mom, Partner, Client"
                  className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3.5 py-2.5 text-sm text-[#3D3830] placeholder:text-[#8B8275] focus:border-[#4A453D] focus:outline-none"
                />
              </div>

              {/* Birth Details — locked post-activation, editable before activation */}
              {editingProfile.is_activated ? (
                <div className="rounded-2xl border border-[#3D3830]/12 bg-[#F1ECE3]/75 p-4 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#3D3830]">
                    <Lock className="h-3.5 w-3.5 text-[#8B7355]" />
                    <span>Birth Details Locked After Activation</span>
                  </div>
                  <p className="text-xs font-mono tabular-nums text-[#5C5449]">
                    {editingProfile.birth_date} · {(editingProfile.birth_time || '').slice(0, 5)} ·{' '}
                    {[editingProfile.birth_city, editingProfile.birth_state, editingProfile.birth_country]
                      .filter(Boolean)
                      .join(', ')}
                  </p>
                  <p className="text-[11px] text-[#6E665B] leading-relaxed">
                    Renaming, short label, primary selection, tags, and current location remain
                    free to update. Contact support for genuine correction of birth details.
                  </p>
                </div>
              ) : (
                <div className="rounded-2xl border border-[#B8965A]/25 bg-[#F7F1E5]/45 p-4 space-y-3">
                  <p className="text-xs font-bold text-[#3D3830]">
                    Birth Details (Editable before activation)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-medium text-[#5C5449] mb-1">
                        Birth Date
                      </label>
                      <CustomDatePicker
                        value={editBirthDate}
                        onChange={setEditBirthDate}
                        ariaLabel="Birth date"
                        surface="elevated"
                        size="md"
                        usePortal
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-[#5C5449] mb-1">
                        Birth Time (24h HH:MM)
                      </label>
                      <input
                        type="text"
                        value={editBirthTime}
                        maxLength={8}
                        onChange={(e) => setEditBirthTime(e.target.value)}
                        placeholder="09:15"
                        className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-2 text-sm font-mono tabular-nums text-[#3D3830] placeholder:text-[#8B8275] focus:border-[#4A453D] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Current Location */}
              <div className="space-y-2 relative">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-medium text-[#5C5449]">
                    Current Location (optional)
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const birthFormatted = [
                        editingProfile.birth_city,
                        editingProfile.birth_state,
                        editingProfile.birth_country,
                      ]
                        .filter(Boolean)
                        .join(', ');
                      setEditLocationQuery(birthFormatted);
                      setSelectedEditLocation(null);
                      setLocationSuggestions([]);
                    }}
                    className="text-[11px] text-[#8B7355] hover:text-[#3D3830] underline underline-offset-2 cursor-pointer"
                  >
                    Same as birth city
                  </button>
                </div>
                <div className="relative">
                  <input
                    type="text"
                    value={editLocationQuery}
                    onChange={(e) => {
                      setEditLocationQuery(e.target.value);
                      setSelectedEditLocation(null);
                    }}
                    placeholder="City, Country (leave blank to clear)"
                    className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3.5 py-2.5 text-sm text-[#3D3830] placeholder:text-[#8B8275] focus:border-[#4A453D] focus:outline-none"
                  />
                  {loadingLocationSuggestions && (
                    <Loader2 className="h-4 w-4 text-[#8B8275] animate-spin absolute right-3 top-1/2 -translate-y-1/2" />
                  )}
                </div>
                {locationSuggestions.length > 0 && (
                  <div className="rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] shadow-lg p-1 max-h-40 overflow-y-auto space-y-0.5">
                    {locationSuggestions.map((place, idx) => (
                      <button
                        key={`modal-loc-${idx}`}
                        type="button"
                        onClick={() => {
                          setSelectedEditLocation(place);
                          setEditLocationQuery(place.label);
                          setLocationSuggestions([]);
                        }}
                        className="w-full text-left rounded-lg px-2.5 py-1.5 text-xs text-[#3D3830] hover:bg-[#F1ECE3] flex items-center gap-2 cursor-pointer"
                      >
                        <MapPin className="h-3 w-3 text-[#8B7355] shrink-0" />
                        <span className="truncate">{place.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Tags */}
              <div className="space-y-2.5">
                <label className="block text-xs font-medium text-[#5C5449]">
                  Tags
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {PRESET_PROFILE_TAGS.map((tag) => {
                    const selected = editTags.some((t) => t.toLowerCase() === tag.toLowerCase());
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleEditTag(tag)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#4A453D] text-[#FAF7F2]'
                            : 'bg-[#F1ECE3] text-[#5C5449] hover:bg-[#EAE3D7] hover:text-[#3D3830]'
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>

                {/* Custom tags already added that aren't in presets */}
                {editTags.filter(
                  (t) => !PRESET_PROFILE_TAGS.some((p) => p.toLowerCase() === t.toLowerCase())
                ).length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {editTags
                      .filter(
                        (t) => !PRESET_PROFILE_TAGS.some((p) => p.toLowerCase() === t.toLowerCase())
                      )
                      .map((custom) => (
                        <button
                          key={custom}
                          type="button"
                          onClick={() => toggleEditTag(custom)}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-[#4A453D] text-[#FAF7F2] text-xs font-medium cursor-pointer"
                        >
                          <span>{custom}</span>
                          <X className="h-3 w-3" />
                        </button>
                      ))}
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={customTagInput}
                    maxLength={24}
                    onChange={(e) => setCustomTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCustomTag();
                      }
                    }}
                    placeholder="Add custom tag..."
                    className="flex-1 rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-2 text-xs text-[#3D3830] placeholder:text-[#8B8275] focus:border-[#4A453D] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomTag}
                    disabled={!customTagInput.trim()}
                    className="rounded-xl border border-[#3D3830]/20 bg-[#F1ECE3] px-3.5 py-2 text-xs font-medium text-[#3D3830] hover:bg-[#EAE3D7] disabled:opacity-40 cursor-pointer"
                  >
                    Add
                  </button>
                </div>
              </div>

              {/* Set as primary + Delete section */}
              <div className="pt-3 border-t border-[#3D3830]/10 flex flex-wrap items-center justify-between gap-3">
                {!editingProfile.is_default ? (
                  <button
                    type="button"
                    disabled={savingEdit}
                    onClick={() => void handleSetAsDefault(editingProfile.id)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/20 bg-[#FDFBF7] px-3.5 py-1.5 text-xs font-medium text-[#3D3830] hover:bg-[#EAE3D7] transition-colors cursor-pointer"
                  >
                    <UserCheck className="h-3.5 w-3.5 text-[#8B7355]" />
                    <span>Set as Your Chart</span>
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-xs text-[#5C5449]">
                    <UserCheck className="h-3.5 w-3.5 text-[#2D6A4F]" />
                    <span>Primary (&quot;You&quot;) chart</span>
                  </span>
                )}

                {confirmDeleteInModal ? (
                  <div className="w-full space-y-2">
                    {editingProfile.is_activated && (
                      <p className="rounded-xl border border-[#A94438]/30 bg-[#A94438]/[0.06] px-3 py-2 text-[11px] text-[#7A3E36] leading-relaxed">
                        Deleting this activated chart permanently removes its one-time activation
                        entitlement, Chart Intelligence snapshots, and all associated analyses.
                      </p>
                    )}
                    <div className="flex items-center gap-2 text-xs">
                      <button
                        type="button"
                        disabled={savingEdit}
                        onClick={() => void handleDeleteFromModal(editingProfile.id)}
                        className="rounded-full bg-[#A94438] px-3 py-1 text-xs font-medium text-[#FAF7F2] hover:opacity-90 cursor-pointer"
                      >
                        Confirm Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteInModal(false)}
                        className="text-xs text-[#8B8275] hover:text-[#3D3830] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteInModal(true)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A94438] hover:underline cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete Birth Chart</span>
                  </button>
                )}
              </div>

              {editError && (
                <p className="rounded-xl bg-[#7A3E36]/10 px-3.5 py-2.5 text-xs text-[#7A3E36]">
                  {editError}
                </p>
              )}

              <div className="pt-2 border-t border-[#3D3830]/10 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={closeEditModal}
                  className="rounded-full px-4 py-2 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-5 py-2.5 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {savingEdit ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Check className="h-3.5 w-3.5" />
                  )}
                  <span>{savingEdit ? 'Saving...' : 'Save Changes'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {lifeContextTarget && (
        <LifeContextModal
          isOpen={Boolean(lifeContextTarget)}
          profileId={lifeContextTarget.id}
          profileName={lifeContextTarget.short_name || lifeContextTarget.name}
          initialContext={lifeContextTarget.life_context_json}
          initialDeepProfile={lifeContextTarget.deep_profile_json}
          initialAnalystNotes={lifeContextTarget.analyst_notes_json}
          getAccessToken={getAccessToken}
          isPreviewMode={isPreviewMode}
          onClose={() => setLifeContextTarget(null)}
          onSaved={(updatedCtx, completeness, extra) => {
            setProfiles((prev) =>
              prev.map((p) =>
                p.id === lifeContextTarget.id
                  ? {
                      ...p,
                      life_context_json: updatedCtx,
                      life_context_completeness: completeness,
                      ...(extra?.deep_profile_json
                        ? { deep_profile_json: extra.deep_profile_json }
                        : {}),
                      ...(extra?.analyst_notes_json
                        ? { analyst_notes_json: extra.analyst_notes_json }
                        : {}),
                    }
                  : p
              )
            );
            setSelectedProfile((prev) =>
              prev && prev.id === lifeContextTarget.id
                ? {
                    ...prev,
                    life_context_json: updatedCtx,
                    life_context_completeness: completeness,
                    ...(extra?.deep_profile_json
                      ? { deep_profile_json: extra.deep_profile_json }
                      : {}),
                    ...(extra?.analyst_notes_json
                      ? { analyst_notes_json: extra.analyst_notes_json }
                      : {}),
                  }
                : prev
            );
          }}
        />
      )}
      {portableExportTarget && (
        <PortableExportModal
          profileId={portableExportTarget.id}
          profileLabel={portableExportTarget.short_name || portableExportTarget.name}
          onClose={() => setPortableExportTarget(null)}
        />
      )}
      {activationTarget && (
        <ChartActivationShowcase
          profile={activationTarget}
          activationCostCredits={activationCostCredits}
          creditsBalance={creditsBalance}
          isAdminExempt={isAdminExempt}
          mode="modal"
          onClose={() => setActivationTarget(null)}
          onBalanceRefresh={refreshUser}
          onActivated={async () => {
            const targetId = activationTarget.id;
            setActivationTarget(null);
            await Promise.all([loadProfiles(), refreshProfiles(), refreshUser()]);
            await handleInspectChart(targetId);
          }}
        />
      )}
    </div>
  );
};

export default ProfileManager;
