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
  isDark?: boolean;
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
  isDark = false,
  onNavigate,
  fallbackProfileId,
  onSelectFallbackProfile,
}) => {
  const navigate = useNavigate();
  const activeProfileCtx = useOptionalActiveProfile();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isRendered, setIsRendered] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setIsRendered(true);
      const raf = requestAnimationFrame(() => {
        setIsVisible(true);
      });
      return () => cancelAnimationFrame(raf);
    }
    setIsVisible(false);
    const timer = window.setTimeout(() => {
      setIsRendered(false);
    }, 240);
    return () => window.clearTimeout(timer);
  }, [isOpen]);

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

  const popoverMenu = isRendered && (
    <div
      role="listbox"
      aria-label="Select active birth profile"
      aria-hidden={!isVisible}
      className={`${
        collapsed
          ? 'absolute left-full top-0 ml-2 z-50 w-64 rounded-2xl border shadow-xl overflow-hidden origin-top-left'
          : 'absolute left-0 right-0 top-full mt-1.5 z-50 rounded-2xl border shadow-xl overflow-hidden origin-top'
      } transition-[opacity,transform] duration-[240ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
        isVisible
          ? 'opacity-100 scale-100 translate-y-0 pointer-events-auto'
          : 'opacity-0 scale-[0.97] -translate-y-2 pointer-events-none'
      } ${
        isDark
          ? 'border-[rgba(236,231,222,0.09)] bg-[#101318] shadow-[0_22px_48px_-14px_rgba(4,6,8,0.82)]'
          : 'border-[#3D3830]/15 bg-[#FDFBF7]'
      }`}
    >
      <div
        className={`px-3 py-2 border-b flex items-center justify-between gap-2 ${
          isDark
            ? 'border-[rgba(236,231,222,0.06)] bg-[#0E1114]/80'
            : 'border-[#3D3830]/10 bg-[#F1ECE3]/75'
        }`}
      >
        <span
          className={`text-[10.5px] font-semibold uppercase tracking-[0.12em] ${
            isDark ? 'text-[#9AA2AC]' : 'text-[#8B8275]'
          }`}
        >
          Birth Profiles
        </span>
        {profiles.length > 0 && (
          <span
            className={`text-[11px] font-mono tabular-nums ${
              isDark ? 'text-[#9AA2AC]' : 'text-[#8B8275]'
            }`}
          >
            {profiles.length}
          </span>
        )}
      </div>

      <div className="max-h-56 overflow-y-auto p-1.5 space-y-0.5">
        {profiles.length === 0 ? (
          <div
            className={`px-2.5 py-3 text-xs leading-relaxed ${
              isDark ? 'text-[#9AA2AC]' : 'text-[#5C5449]'
            }`}
          >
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
                className={`w-full flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors motion-reduce:transition-none cursor-pointer ${
                  isDark
                    ? isSelected
                      ? 'bg-[#1F252D] text-[#ECE7DE]'
                      : 'text-[#9AA2AC] hover:bg-[#1B2027] hover:text-[#ECE7DE]'
                    : isSelected
                    ? 'bg-[rgba(234,227,215,0.85)] text-[#3D3830]'
                    : 'text-[#5C5449] hover:bg-[#F1ECE3]/80 hover:text-[#3D3830]'
                }`}
              >
                <span
                  className={`h-7 w-7 rounded-full flex items-center justify-center shrink-0 ${
                    isDark
                      ? isSelected
                        ? 'cc-glass-orb cc-brass-ring text-[#CBB894]'
                        : 'cc-glass-orb text-[#9AA2AC]'
                      : 'bg-[#EAE3D7] border border-[#3D3830]/10 text-[#8B7355]'
                  }`}
                >
                  <User className="h-3.5 w-3.5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span
                    className={`block truncate text-xs font-semibold ${
                      isDark ? 'text-[#ECE7DE]' : 'text-[#3D3830]'
                    }`}
                  >
                    {label}
                  </span>
                  {metaParts.length > 0 && (
                    <span
                      className={`block truncate text-[11px] ${
                        isDark ? 'text-[#9AA2AC]' : 'text-[#8B8275]'
                      }`}
                    >
                      {metaParts.join(' · ')}
                    </span>
                  )}
                </span>
                {isSelected && <Check className={`h-3.5 w-3.5 shrink-0 ${isDark ? 'text-[#CBB894]' : 'text-[#B8965A]'}`} />}
              </button>
            );
          })
        )}
      </div>

      <div
        className={`border-t p-1.5 space-y-0.5 ${
          isDark
            ? 'border-[rgba(236,231,222,0.06)] bg-[#0E1114]/80'
            : 'border-[#3D3830]/10 bg-[#FAF7F2]'
        }`}
      >
        <button
          type="button"
          onClick={() => handleGoTo('/app/profiles?new=1')}
          className={`w-full flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-semibold transition-colors motion-reduce:transition-none cursor-pointer ${
            isDark
              ? 'text-[#ECE7DE] hover:bg-[#1B2027]'
              : 'text-[#3D3830] hover:bg-[#EAE3D7]/60'
          }`}
        >
          <Plus className={`h-3.5 w-3.5 shrink-0 ${isDark ? 'text-[#CBB894]' : 'text-[#8B7355]'}`} />
          <span className="whitespace-nowrap">Add New Profile</span>
        </button>
        <button
          type="button"
          onClick={() => handleGoTo('/app/profiles')}
          className={`w-full flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium transition-colors motion-reduce:transition-none cursor-pointer ${
            isDark
              ? 'text-[#9AA2AC] hover:bg-[#1B2027] hover:text-[#ECE7DE]'
              : 'text-[#5C5449] hover:bg-[#EAE3D7]/60 hover:text-[#3D3830]'
          }`}
        >
          <Settings2 className={`h-3.5 w-3.5 shrink-0 ${isDark ? 'text-[#9AA2AC]' : 'text-[#8B8275]'}`} />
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
            className={`h-10 w-10 rounded-xl flex items-center justify-center transition-colors motion-reduce:transition-none cursor-pointer ${
              isDark
                ? isOpen
                  ? 'bg-[#1F252D] text-[#ECE7DE]'
                  : 'bg-[#181D23] text-[#CBB894] hover:bg-[#1B2027]'
                : isOpen
                ? 'bg-[#FDFBF7] border border-[#3D3830]/25 text-[#3D3830] shadow-[0_1px_2px_rgba(61,56,48,0.06)]'
                : 'bg-[#FDFBF7]/90 border border-[rgba(61,56,48,0.12)] text-[#8B7355] hover:bg-[#FDFBF7] hover:text-[#3D3830]'
            }`}
          >
            <span
              className={`h-7 w-7 rounded-full flex items-center justify-center ${
                isDark ? 'cc-glass-orb cc-brass-ring text-[#CBB894]' : 'bg-[#EAE3D7] text-[#8B7355]'
              }`}
            >
              <User className="h-3.5 w-3.5" />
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
        className={`w-full flex items-center gap-2.5 rounded-2xl px-3 py-2.5 text-left transition-colors motion-reduce:transition-none cursor-pointer ${
          isDark
            ? isOpen
              ? 'bg-[#1F252D]'
              : 'bg-[#181D23] hover:bg-[#1B2027]'
            : isOpen
            ? 'bg-[#FDFBF7] border border-[rgba(61,56,48,0.22)] shadow-[0_1px_2px_rgba(61,56,48,0.06)]'
            : 'bg-[#FDFBF7]/90 border border-[rgba(61,56,48,0.12)] hover:bg-[#FDFBF7] hover:border-[#3D3830]/20'
        }`}
      >
        <span
          className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 ${
            isDark
              ? 'cc-glass-orb cc-brass-ring text-[#CBB894]'
              : 'bg-[#EAE3D7] border border-[rgba(61,56,48,0.08)] text-[#8B7355]'
          }`}
        >
          <User className="h-4 w-4" />
        </span>

        <span className="min-w-0 flex-1">
          <span
            className={`block truncate text-[13px] font-semibold leading-tight ${
              isDark ? 'text-[#ECE7DE]' : 'text-[#3D3830]'
            }`}
          >
            {displayName}
          </span>
          <span
            className={`block truncate text-[11px] leading-tight mt-0.5 ${
              isDark ? 'text-[#9AA2AC]' : 'text-[#8B8275]'
            }`}
          >
            {displaySubtitle}
          </span>
        </span>

        <ChevronsUpDown
          className={`h-3.5 w-3.5 shrink-0 ${isDark ? 'text-[#9AA2AC]' : 'text-[#8B8275]'}`}
        />
      </button>

      {popoverMenu}
    </div>
  );
};

export default SidebarProfileSwitcher;
