import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Check,
  ChevronsUpDown,
  Plus,
  Settings2,
  User,
} from 'lucide-react';
import {
  ACTIVE_PROFILE_STORAGE_KEY,
  useOptionalActiveProfile,
  type ActiveProfileMeta,
} from '../ActiveProfileContext';
import Tooltip from '../Tooltip';

export interface SidebarProfileSwitcherProps {
  collapsed?: boolean;
  onNavigate?: () => void;
  /** Optional fallback active profile ID if mounted outside ActiveProfileProvider */
  fallbackProfileId?: string;
  onSelectFallbackProfile?: (id: string) => void;
}

function getProfileShortLabel(profile: ActiveProfileMeta): string {
  const short = profile.short_name?.trim();
  if (short) return short;
  const full = profile.name?.trim();
  if (full) return full;
  return profile.is_default ? 'You' : 'Birth Profile';
}

function getProfileSubtitle(profile: ActiveProfileMeta): string {
  if (profile.is_default) {
    return 'Active profile · You';
  }
  const location = [profile.birth_city, profile.birth_country]
    .filter((v): v is string => Boolean(v && v.trim()))
    .join(', ');
  if (location) {
    return location;
  }
  if (profile.relationship?.trim()) {
    return `Active profile · ${profile.relationship.trim()}`;
  }
  return 'Active profile';
}

const SidebarProfileSwitcher: React.FC<SidebarProfileSwitcherProps> = ({
  collapsed = false,
  onNavigate,
  fallbackProfileId,
  onSelectFallbackProfile,
}) => {
  const navigate = useNavigate();
  const activeProfileCtx = useOptionalActiveProfile();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const [localFallbackId, setLocalFallbackId] = useState<string>(() => {
    if (fallbackProfileId) return fallbackProfileId;
    try {
      return localStorage.getItem(ACTIVE_PROFILE_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });

  const profiles = activeProfileCtx?.profiles ?? [];
  const activeProfileId = activeProfileCtx?.activeProfileId || localFallbackId;

  const activeProfile = useMemo(() => {
    if (activeProfileCtx?.activeProfile) {
      return activeProfileCtx.activeProfile;
    }
    if (profiles.length > 0) {
      return (
        profiles.find((p) => p.id === activeProfileId) ||
        profiles.find((p) => p.is_default) ||
        profiles[0]
      );
    }
    return null;
  }, [activeProfileCtx?.activeProfile, activeProfileId, profiles]);

  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleSelectProfile = (id: string) => {
    if (activeProfileCtx) {
      activeProfileCtx.setActiveProfileId(id);
    } else {
      setLocalFallbackId(id);
      try {
        localStorage.setItem(ACTIVE_PROFILE_STORAGE_KEY, id);
      } catch {
        // ignore storage failures
      }
      onSelectFallbackProfile?.(id);
    }
    setIsOpen(false);
  };

  const handleGoTo = (path: string) => {
    setIsOpen(false);
    navigate(path);
    onNavigate?.();
  };

  const displayName = activeProfile
    ? getProfileShortLabel(activeProfile)
    : activeProfileCtx?.isLoading
    ? 'Loading profile…'
    : 'My Birth Profile';

  const displaySubtitle = activeProfile
    ? getProfileSubtitle(activeProfile)
    : 'Add or select profile';

  const popoverMenu = isOpen && (
    <div
      role="listbox"
      aria-label="Select active birth profile"
      className={
        collapsed
          ? 'absolute left-full top-0 ml-2 z-50 w-64 rounded-2xl border border-[#3D3830]/15 bg-[#FDFBF7] shadow-xl overflow-hidden'
          : 'absolute left-0 right-0 top-full mt-1.5 z-50 rounded-2xl border border-[#3D3830]/15 bg-[#FDFBF7] shadow-xl overflow-hidden'
      }
    >
      <div className="px-3 py-2 border-b border-[#3D3830]/10 bg-[#F1ECE3]/75 flex items-center justify-between gap-2">
        <span className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#8B8275]">
          Birth Profiles
        </span>
        {profiles.length > 0 && (
          <span className="text-[11px] font-mono tabular-nums text-[#8B8275]">
            {profiles.length}
          </span>
        )}
      </div>

      <div className="max-h-56 overflow-y-auto p-1.5 space-y-0.5">
        {profiles.length === 0 ? (
          <div className="px-2.5 py-3 text-xs text-[#5C5449] leading-relaxed">
            No saved birth profiles yet. Add your birth details to unlock personal insights.
          </div>
        ) : (
          profiles.map((p) => {
            const isSelected = p.id === activeProfile?.id;
            const label = getProfileShortLabel(p);
            const metaParts = [
              p.is_default ? 'You' : p.relationship?.trim() || null,
              p.birth_city?.trim() || null,
            ].filter(Boolean);
            return (
              <button
                key={p.id}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => handleSelectProfile(p.id)}
                className={`w-full flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#EAE3D7]/85 text-[#3D3830]'
                    : 'text-[#5C5449] hover:bg-[#F1ECE3]/80 hover:text-[#3D3830]'
                }`}
              >
                <span className="h-7 w-7 rounded-full bg-[#EAE3D7] border border-[#3D3830]/10 flex items-center justify-center shrink-0 text-[#8B7355]">
                  <User className="h-3.5 w-3.5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-semibold text-[#3D3830]">
                    {label}
                  </span>
                  {metaParts.length > 0 && (
                    <span className="block truncate text-[11px] text-[#8B8275]">
                      {metaParts.join(' · ')}
                    </span>
                  )}
                </span>
                {isSelected && <Check className="h-3.5 w-3.5 shrink-0 text-[#B8965A]" />}
              </button>
            );
          })
        )}
      </div>

      <div className="border-t border-[#3D3830]/10 bg-[#FAF7F2] p-1.5 space-y-0.5">
        <button
          type="button"
          onClick={() => handleGoTo('/app/profiles?new=1')}
          className="w-full flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-semibold text-[#3D3830] hover:bg-[#EAE3D7]/60 transition-colors cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5 shrink-0 text-[#8B7355]" />
          <span className="whitespace-nowrap">Add New Profile</span>
        </button>
        <button
          type="button"
          onClick={() => handleGoTo('/app/profiles')}
          className="w-full flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-[#5C5449] hover:bg-[#EAE3D7]/60 hover:text-[#3D3830] transition-colors cursor-pointer"
        >
          <Settings2 className="h-3.5 w-3.5 shrink-0 text-[#8B8275]" />
          <span className="whitespace-nowrap">Manage Profiles</span>
        </button>
      </div>
    </div>
  );

  if (collapsed) {
    return (
      <div ref={containerRef} className="relative flex justify-center px-2 pt-2.5 pb-1">
        <Tooltip content={`Active profile: ${displayName}`} placement="right">
          <button
            type="button"
            onClick={() => setIsOpen((v) => !v)}
            aria-expanded={isOpen}
            aria-haspopup="listbox"
            aria-label={`Switch active profile (${displayName})`}
            className={`h-10 w-10 rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
              isOpen
                ? 'bg-[#FDFBF7] border-[#3D3830]/25 text-[#3D3830] shadow-xs'
                : 'bg-[#FDFBF7]/90 border-[#3D3830]/12 text-[#8B7355] hover:bg-[#FDFBF7] hover:text-[#3D3830]'
            }`}
          >
            <span className="h-7 w-7 rounded-full bg-[#EAE3D7] flex items-center justify-center">
              <User className="h-3.5 w-3.5 text-[#8B7355]" />
            </span>
          </button>
        </Tooltip>
        {popoverMenu}
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative px-2.5 pt-2.5 pb-1">
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-label={`Active birth profile: ${displayName}`}
        className={`w-full flex items-center gap-2.5 rounded-2xl border px-3 py-2.5 text-left transition-colors cursor-pointer ${
          isOpen
            ? 'bg-[#FDFBF7] border-[#3D3830]/22 shadow-xs'
            : 'bg-[#FDFBF7]/90 border-[#3D3830]/12 hover:bg-[#FDFBF7] hover:border-[#3D3830]/20'
        }`}
      >
        <span className="h-8 w-8 rounded-full bg-[#EAE3D7] border border-[#3D3830]/8 flex items-center justify-center shrink-0 text-[#8B7355]">
          <User className="h-4 w-4" />
        </span>

        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13px] font-semibold text-[#3D3830] leading-tight">
            {displayName}
          </span>
          <span className="block truncate text-[11px] text-[#8B8275] leading-tight mt-0.5">
            {displaySubtitle}
          </span>
        </span>

        <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-[#8B8275]" />
      </button>

      {popoverMenu}
    </div>
  );
};

export default SidebarProfileSwitcher;
