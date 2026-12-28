import React, { useEffect, useRef, useState } from 'react';
import {
  Brain,
  ChevronDown,
  Lock,
  Sparkles,
  Type,
  UserCheck,
  Languages,
} from 'lucide-react';
import type { AstrologyMode } from './AuthContext';
import AstrologyModeToggle from './AstrologyModeToggle';
import { ReadingModeButton } from './ui/ReadingModeButton';
import CustomSelect from './CustomSelect';
import QuickLanguagePopover from './QuickLanguagePopover';
import {
  COMPANION_LABEL_PLURAL,
  type ChatCatalog,
  type ChatNumericFont,
  type ChatProfile,
  type ChatReadingFont,
} from './chatTypes';
import type { ChatFontSize, UserNumericFontChoice } from './ChatSettingsModal';
import type { ReadingMode } from '../../lib/dualReading';
import type { ReaderAtmospherePreference } from '../../lib/experienceTheme';

interface ChatSettingsDrawerProps {
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
  activePillar: 'council' | 'companion' | 'clarity';
  isThreadLocked: boolean;
  catalog: ChatCatalog | null;
  profiles: ChatProfile[];
  activeProfileId: string | null;
  expertSlug: string;
  astrologyMode: AstrologyMode;
  responseMode: ReadingMode;
  readingFont?: ChatReadingFont;
  fontSize: ChatFontSize;
  userNumericFont?: UserNumericFontChoice;
  platformNumericFont?: ChatNumericFont;
  languageSlug: string;
  suggestionsAutoExpand: boolean;
  useFullProfileMemory: boolean;
  onSwitchProfile: (profileId: string | null) => void;
  onChangeExpert: (slug: string) => void;
  onChangeAstrologyMode: (mode: AstrologyMode) => void;
  onChangeResponseMode: (nextMode: ReadingMode) => void;
  onChangeReadingFont?: (font: ChatReadingFont) => void;
  onChangeFontSize: (size: ChatFontSize) => void;
  onChangeNumericFont?: (font: ChatNumericFont) => void;
  onChangeLanguage: (slug: string) => void;
  onToggleSuggestionsExpanded: (nextExpanded: boolean) => void;
  onToggleMemory: () => void;
  onOpenMemoryInspector?: () => void;
  hasExperienceAtmosphere?: boolean;
  readerAtmosphere?: ReaderAtmospherePreference;
  onToggleReaderAtmosphere?: () => void;
}

const FONT_SIZE_OPTIONS: Array<{ id: ChatFontSize; label: string; px: string }> = [
  { id: 'sm', label: 'Compact', px: '13px' },
  { id: 'base', label: 'Balanced', px: '15px' },
  { id: 'lg', label: 'Large', px: '17px' },
];

const getProfileDisplayLabel = (p: ChatProfile): string => {
  const short = p.short_name?.trim();
  if (p.is_default) {
    return short ? `You (${short})` : 'You';
  }
  return short || p.name;
};

const getLockedTraditionLabel = (expertSlug: string): string => {
  if (expertSlug === 'tarot_reader') return 'Tarot';
  if (expertSlug === 'numerologist') return 'Numerology';
  if (expertSlug === 'parashari') return 'Parashari';
  if (expertSlug === 'kp_precision') return 'KP Astrology';
  if (expertSlug === 'jaimini') return 'Jaimini';
  if (expertSlug === 'hellenistic_astrologer') return 'Hellenistic';
  if (expertSlug === 'western_astrologer' || expertSlug === 'modern_astrologer') {
    return 'Western';
  }
  return 'Vedic';
};

/**
 * Animated pull-down Chat Settings drawer anchored flush beneath the Chat header.
 * Uses pure overlay positioning so opening/closing never shifts or reflows the
 * conversation scroll position. All preferences auto-apply immediately via the
 * existing ChatWorkspace persistence handlers.
 */
const ChatSettingsDrawer: React.FC<ChatSettingsDrawerProps> = ({
  isOpen,
  onToggle,
  onClose,
  activePillar,
  isThreadLocked,
  catalog,
  profiles,
  activeProfileId,
  expertSlug,
  astrologyMode,
  responseMode,
  fontSize,
  languageSlug,
  suggestionsAutoExpand,
  useFullProfileMemory,
  onSwitchProfile,
  onChangeExpert,
  onChangeAstrologyMode,
  onChangeResponseMode,
  onChangeFontSize,
  onChangeLanguage,
  onToggleSuggestionsExpanded,
  onToggleMemory,
  onOpenMemoryInspector,
  hasExperienceAtmosphere = false,
  readerAtmosphere = 'on',
  onToggleReaderAtmosphere,
}) => {
  const handleRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const [dragOffsetY, setDragOffsetY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartYRef = useRef<number | null>(null);
  const dragPointerIdRef = useRef<number | null>(null);

  const activeFontSizePx =
    FONT_SIZE_OPTIONS.find((opt) => opt.id === fontSize)?.px || '15px';

  const activeProfileObj = profiles.find((p) => p.id === activeProfileId);
  const activeProfileLabel = activeProfileObj
    ? getProfileDisplayLabel(activeProfileObj)
    : 'General (No Chart)';
  const activeExpertLabel =
    catalog?.experts.find((opt) => opt.slug === expertSlug)?.displayName ||
    'Vedic Astrologer';
  const lockedTraditionLabel = getLockedTraditionLabel(expertSlug);

  // Mark panel inert when closed so hidden controls cannot receive focus
  useEffect(() => {
    const el = panelRef.current;
    if (!el) return;
    (el as HTMLDivElement & { inert: boolean }).inert = !isOpen;
  }, [isOpen]);

  // Reset drag state whenever drawer toggles
  useEffect(() => {
    if (!isOpen) {
      setDragOffsetY(0);
      setIsDragging(false);
      dragStartYRef.current = null;
      dragPointerIdRef.current = null;
    }
  }, [isOpen]);

  // Close on Escape (defer if a portaled CustomSelect listbox is open)
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      if (
        document.querySelector('[role="listbox"]') ||
        document.querySelector('[data-language-popover="true"]')
      ) {
        return;
      }
      e.preventDefault();
      onClose();
      handleRef.current?.focus();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const handleDragStart = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isOpen) return;
    // Ignore drags starting on interactive form controls
    const target = e.target as HTMLElement | null;
    if (target?.closest('button, input, select, a, [role="combobox"], [role="switch"]')) {
      return;
    }
    dragStartYRef.current = e.clientY;
    dragPointerIdRef.current = e.pointerId;
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleDragMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartYRef.current === null || dragPointerIdRef.current !== e.pointerId) {
      return;
    }
    const delta = e.clientY - dragStartYRef.current;
    // Allow upward drag to dismiss; slight dampened pull-down resistance
    setDragOffsetY(delta < 0 ? delta : Math.min(18, delta * 0.18));
  };

  const handleDragEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartYRef.current === null || dragPointerIdRef.current !== e.pointerId) {
      return;
    }
    const delta = e.clientY - dragStartYRef.current;
    dragStartYRef.current = null;
    dragPointerIdRef.current = null;
    setIsDragging(false);
    setDragOffsetY(0);
    if (delta <= -44) {
      onClose();
    }
  };

  const panelTransform = !isOpen
    ? 'translateY(-100%)'
    : dragOffsetY !== 0
    ? `translateY(${dragOffsetY}px)`
    : 'translateY(0)';

  return (
    <>
      {/* Subtle full-viewport scrim beneath the header when open */}
      <div
        aria-hidden={!isOpen}
        onClick={onClose}
        className={`fixed inset-0 z-30 bg-[#3D3830]/18 backdrop-blur-[1px] transition-opacity duration-[240ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      />

      {/* Slim visible "Settings" handle attached flush beneath right edge of header */}
      <button
        ref={handleRef}
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        aria-controls="cc-chat-settings-drawer"
        aria-label={isOpen ? 'Close chat settings panel' : 'Open chat settings panel'}
        className={`absolute right-2.5 sm:right-4 md:right-6 top-full z-40 inline-flex items-center gap-1 rounded-b-xl border-x border-b border-t-0 px-2.5 py-[3px] text-[10.5px] font-semibold tracking-wide transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none cursor-pointer cc-focus-ring before:absolute before:-inset-x-1 before:-bottom-2 before:top-0 before:content-[''] ${
          isOpen
            ? 'opacity-0 pointer-events-none -translate-y-1 border-[#3D3830]/15 bg-[#FDFBF7] text-[#3D3830]'
            : 'opacity-100 border-[#3D3830]/14 bg-[#FDFBF7] text-[#5C5449] shadow-[0_3px_8px_-3px_rgba(61,56,48,0.16)] hover:bg-[#F1ECE3] hover:text-[#3D3830]'
        }`}
      >
        <span>Settings</span>
        <ChevronDown
          className={`h-3 w-3 text-[#8B7355] transition-transform duration-[240ms] motion-reduce:transition-none ${
            isOpen ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {/* Overflow-clipping overlay rail flush under the header so panel slides cleanly out */}
      <div
        className={`absolute left-0 right-0 top-full z-40 overflow-hidden sm:left-auto sm:right-4 md:right-6 sm:w-[440px] sm:max-w-[calc(100vw-1.5rem)] ${
          isOpen ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
      >
        <div
          ref={panelRef}
          id="cc-chat-settings-drawer"
          role="dialog"
          aria-label="Chat settings"
          aria-hidden={!isOpen}
          style={{ transform: panelTransform }}
          className={`w-full rounded-b-2xl border-x border-b border-t-0 border-[#3D3830]/15 bg-[#FDFBF7] shadow-[0_20px_48px_-14px_rgba(61,56,48,0.28),0_4px_12px_-4px_rgba(61,56,48,0.08)] motion-reduce:transition-none ${
            isDragging
              ? 'transition-none'
              : 'transition-[transform,opacity] duration-[240ms] ease-[cubic-bezier(0.16,1,0.3,1)]'
          } ${isOpen ? 'opacity-100' : 'opacity-0'}`}
        >
          {/* Compact header bar inside the drawer (drag up to close) */}
          <div
            onPointerDown={handleDragStart}
            onPointerMove={handleDragMove}
            onPointerUp={handleDragEnd}
            onPointerCancel={handleDragEnd}
            className="flex items-center justify-between gap-2 px-4 py-2.5 bg-[#F1ECE3]/85 border-b border-[#3D3830]/10 touch-none select-none cursor-grab active:cursor-grabbing"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-[12px] font-bold tracking-tight text-[#3D3830]">
                Settings
              </span>
              <span className="text-[10.5px] text-[#8B8275] truncate">
                Changes apply immediately
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Collapse settings"
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-[#5C5449] hover:bg-[#EAE3D7] hover:text-[#3D3830] transition-colors cursor-pointer cc-focus-ring"
            >
              <span>Close</span>
              <ChevronDown
                className={`h-3.5 w-3.5 text-[#8B7355] transition-transform duration-[240ms] motion-reduce:transition-none ${
                  isOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>
          </div>

          {/* Scrollable compact preferences body */}
          <div className="max-h-[70dvh] sm:max-h-[72dvh] overflow-y-auto overscroll-contain px-4 py-3.5 space-y-3.5">
            {/* Group 1: Language (readily accessible at top with compact 28-language switcher) */}
            <section className="pb-3 border-b border-[#3D3830]/10">
              <div className="flex items-center justify-between gap-3 rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] px-3 py-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Languages
                    className="h-3.5 w-3.5 text-[#8B7355] shrink-0"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="text-[11.5px] font-bold text-[#3D3830] leading-tight">
                      Language
                    </p>
                    <p className="text-[10px] text-[#8B8275] leading-tight mt-0.5 truncate">
                      Switch anytime mid-chat
                    </p>
                  </div>
                </div>
                <QuickLanguagePopover
                  variant="pill"
                  portal
                  value={languageSlug}
                  availableLanguages={catalog?.languages}
                  onChange={onChangeLanguage}
                  ariaLabel="Select language"
                  triggerClassName="max-w-[180px]"
                />
              </div>
            </section>

            {/* Group 2: Consultation Context (Council mode) */}
            {activePillar === 'council' && (
              <section className="space-y-2.5 pb-3 border-b border-[#3D3830]/10">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#3D3830]">
                    <Sparkles className="h-3.5 w-3.5 text-[#8B7355]" aria-hidden="true" />
                    <span>Reading</span>
                  </div>
                  {isThreadLocked && (
                    <span className="inline-flex items-center gap-1 rounded-md border border-[#3D3830]/12 bg-[#F1ECE3] px-1.5 py-0.5 text-[10px] font-medium text-[#5C5449]">
                      <Lock className="h-2.5 w-2.5 text-[#8B8275]" aria-hidden="true" />
                      <span>Context locked</span>
                    </span>
                  )}
                </div>

                {/* Reading Mode + Tradition side-by-side */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] px-3 py-2">
                    <span className="text-[11px] font-medium text-[#5C5449]">Mode</span>
                    <ReadingModeButton
                      variant="compact"
                      effectiveMode={responseMode}
                      onToggle={onChangeResponseMode}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] px-3 py-2">
                    <span className="text-[11px] font-medium text-[#5C5449]">Tradition</span>
                    {isThreadLocked ? (
                      <span className="inline-flex items-center gap-1 rounded-lg border border-[#3D3830]/14 bg-[#F1ECE3] px-2 py-1 text-[11px] font-semibold text-[#5C5449]">
                        <Lock className="h-2.5 w-2.5 text-[#8B8275]" aria-hidden="true" />
                        <span>{lockedTraditionLabel}</span>
                      </span>
                    ) : (
                      <AstrologyModeToggle
                        size="xs"
                        value={astrologyMode}
                        onChange={onChangeAstrologyMode}
                      />
                    )}
                  </div>
                </div>

                {/* Birth Profile + Council Guide */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="min-w-0">
                    <label className="block text-[10.5px] font-semibold text-[#5C5449] mb-1">
                      Birth Profile
                    </label>
                    {isThreadLocked ? (
                      <div className="flex items-center gap-1.5 rounded-xl border border-[#3D3830]/12 bg-[#F1ECE3]/80 px-2.5 py-2 text-[11.5px] font-medium text-[#3D3830]">
                        <Lock className="h-3 w-3 text-[#8B8275] shrink-0" aria-hidden="true" />
                        <span className="truncate">{activeProfileLabel}</span>
                      </div>
                    ) : (
                      <CustomSelect
                        value={activeProfileId || ''}
                        onChange={(val) => onSwitchProfile(val || null)}
                        ariaLabel="Select birth profile"
                        size="xs"
                        surface="canvas"
                        className="w-full"
                        icon={<UserCheck className="h-3 w-3 text-[#8B8275]" />}
                        options={[
                          { value: '', label: 'General (No Chart)' },
                          ...profiles.map((p) => ({
                            value: p.id,
                            label: getProfileDisplayLabel(p),
                          })),
                        ]}
                      />
                    )}
                  </div>

                  <div className="min-w-0">
                    <label className="block text-[10.5px] font-semibold text-[#5C5449] mb-1">
                      Guide
                    </label>
                    {isThreadLocked ? (
                      <div className="flex items-center gap-1.5 rounded-xl border border-[#3D3830]/12 bg-[#F1ECE3]/80 px-2.5 py-2 text-[11.5px] font-medium text-[#3D3830]">
                        <Lock className="h-3 w-3 text-[#8B8275] shrink-0" aria-hidden="true" />
                        <span className="truncate">{activeExpertLabel}</span>
                      </div>
                    ) : (
                      <CustomSelect
                        value={expertSlug}
                        onChange={onChangeExpert}
                        ariaLabel="Select council guide"
                        size="xs"
                        surface="canvas"
                        className="w-full"
                        options={(catalog?.experts || []).map((opt) => ({
                          value: opt.slug,
                          label: opt.displayName,
                        }))}
                      />
                    )}
                  </div>
                </div>

                {isThreadLocked && (
                  <p className="text-[10.5px] text-[#8B8275] leading-snug">
                    Tradition, birth profile, and guide stay locked once a chat begins. Start a New Chat to switch them.
                  </p>
                )}
              </section>
            )}

            {/* Group 3: Font Size (Compact / Balanced / Large only) */}
            <section className="space-y-2 pb-3 border-b border-[#3D3830]/10">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#3D3830]">
                  <Type className="h-3.5 w-3.5 text-[#8B7355]" aria-hidden="true" />
                  <span>Font Size</span>
                </div>
                <span className="text-[10.5px] text-[#8B8275] tabular-nums">
                  {activeFontSizePx}
                </span>
              </div>

              <div
                role="group"
                aria-label="Reading font size"
                className="grid grid-cols-3 gap-1 rounded-xl bg-[#F1ECE3] p-1 border border-[#3D3830]/10"
              >
                {FONT_SIZE_OPTIONS.map((opt) => {
                  const active = fontSize === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onChangeFontSize(opt.id)}
                      className={`h-7 rounded-[9px] text-[11px] transition-all duration-150 cursor-pointer cc-focus-ring ${
                        active
                          ? 'bg-[#4A453D] text-[#FAF7F2] font-bold shadow-xs'
                          : 'text-[#5C5449] font-semibold hover:text-[#3D3830]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Group 4: Suggestions & Memory Toggles */}
            <section className="space-y-2">
              <div className="flex items-center justify-between gap-3 rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] px-3 py-2">
                <div className="min-w-0">
                  <p className="text-[11.5px] font-semibold text-[#3D3830] leading-tight">
                    Suggestions
                  </p>
                  <p className="text-[10.5px] text-[#8B8275] leading-tight mt-0.5">
                    {suggestionsAutoExpand ? 'Expanded below replies' : 'Collapsed by default'}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={suggestionsAutoExpand}
                  aria-label="Toggle default expansion for Suggestions"
                  onClick={() => onToggleSuggestionsExpanded(!suggestionsAutoExpand)}
                  className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 motion-reduce:transition-none cursor-pointer cc-focus-ring ${
                    suggestionsAutoExpand ? 'bg-[#4A453D]' : 'bg-[#D6CEC0]'
                  }`}
                >
                  <span
                    className={`h-4 w-4 rounded-full bg-[#FDFBF7] shadow-xs transition-transform duration-200 motion-reduce:transition-none ${
                      suggestionsAutoExpand ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <div className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] px-3 py-2 space-y-1.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11.5px] font-semibold text-[#3D3830] leading-tight">
                      {activeProfileId
                        ? 'Profile Memory'
                        : expertSlug === 'learn_astrology'
                        ? 'Learning Memory'
                        : 'Session Memory'}
                    </p>
                    <p className="text-[10.5px] text-[#8B8275] leading-tight mt-0.5">
                      {activeProfileId
                        ? 'Carry context across sessions for this chart'
                        : expertSlug === 'learn_astrology'
                        ? 'Carry study progress across lessons'
                        : 'Carry context across General chats'}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={useFullProfileMemory}
                    aria-label="Toggle longitudinal memory"
                    onClick={onToggleMemory}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors shrink-0 cursor-pointer cc-focus-ring ${
                      useFullProfileMemory
                        ? 'border-[#3D3830]/25 bg-[#4A453D] text-[#FAF7F2]'
                        : 'border-[#3D3830]/15 bg-[#F1ECE3] text-[#5C5449]'
                    }`}
                  >
                    <Brain className="h-3 w-3" aria-hidden="true" />
                    <span>{useFullProfileMemory ? 'On' : 'Off'}</span>
                  </button>
                </div>

                {onOpenMemoryInspector && (
                  <div className="pt-1.5 border-t border-[#3D3830]/8 flex items-center justify-between gap-2">
                    <span className="text-[10px] text-[#8B8275] truncate">
                      Manage what {COMPANION_LABEL_PLURAL.toLowerCase()} remember
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenMemoryInspector();
                      }}
                      className="text-[10.5px] font-semibold text-[#3D3830] underline underline-offset-4 hover:text-[#8B7355] transition-colors shrink-0 cursor-pointer cc-focus-ring"
                    >
                      Inspect memory
                    </button>
                  </div>
                )}
              </div>
            </section>

            {hasExperienceAtmosphere && onToggleReaderAtmosphere && (
              <section className="pt-0.5">
                <div className="flex items-center justify-between gap-3 rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] px-3 py-2.5">
                  <div className="min-w-0">
                    <p className="text-[11.5px] font-bold text-[#3D3830] leading-tight">
                      Backdrop Atmosphere
                    </p>
                    <p className="text-[10.5px] text-[#8B8275] leading-tight mt-0.5">
                      {readerAtmosphere === 'calm'
                        ? 'Calm Paper — distraction-free warm ivory reading'
                        : 'Rich wallpaper and adaptive smoked glass enabled'}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={readerAtmosphere === 'on'}
                    aria-label="Toggle backdrop atmosphere"
                    onClick={onToggleReaderAtmosphere}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors shrink-0 cursor-pointer cc-focus-ring ${
                      readerAtmosphere === 'on'
                        ? 'border-[#B8965A]/55 bg-[#121210] text-[#ECE7DE]'
                        : 'border-[#3D3830]/15 bg-[#F1ECE3] text-[#5C5449]'
                    }`}
                  >
                    <Sparkles className="h-3 w-3 text-[#B8965A]" aria-hidden="true" />
                    <span>{readerAtmosphere === 'on' ? 'On' : 'Calm'}</span>
                  </button>
                </div>
              </section>
            )}
          </div>

          {/* Subtle swipe-up grip bar at bottom edge (mobile & touch friendly) */}
          <div
            onPointerDown={handleDragStart}
            onPointerMove={handleDragMove}
            onPointerUp={handleDragEnd}
            onPointerCancel={handleDragEnd}
            onClick={onClose}
            role="presentation"
            className="flex items-center justify-center py-2 border-t border-[#3D3830]/6 touch-none cursor-grab active:cursor-grabbing"
          >
            <span className="h-1 w-9 rounded-full bg-[#3D3830]/20" aria-hidden="true" />
          </div>
        </div>
      </div>
    </>
  );
};

export default ChatSettingsDrawer;
