import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  buildChatbotStudioUrl,
  isValidStudioSection,
  normalizeSubTabForSection,
  type StudioSection,
} from './chatbotStudioTypes';

const SESSION_STORAGE_KEY = 'cc_admin_chatbot_studio_nav_v1';

interface PersistedNavState {
  section: StudioSection;
  guide: string;
  tab: string;
}

function readSessionFallback(): Partial<PersistedNavState> {
  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    return {
      section: isValidStudioSection(typeof parsed.section === 'string' ? parsed.section : null)
        ? (parsed.section as StudioSection)
        : undefined,
      guide: typeof parsed.guide === 'string' && parsed.guide.trim() ? parsed.guide.trim() : undefined,
      tab: typeof parsed.tab === 'string' ? parsed.tab.trim() : undefined,
    };
  } catch {
    return {};
  }
}

function writeSessionFallback(state: PersistedNavState) {
  try {
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Non-fatal in private browsing / restricted storage
  }
}

/**
 * Keeps Chatbot Studio `section`, `guide`, and `tab` synchronized with URL query params
 * (with sessionStorage fallback when arriving cleanly at `/app/admin/chatbot`),
 * so refreshes and round-trips to Prompt Library restore the exact view.
 */
export function useChatbotNavState(defaultGuide = 'vedic_astrologer') {
  const [searchParams, setSearchParams] = useSearchParams();

  const resolveInitial = (): PersistedNavState => {
    const urlSection = searchParams.get('section');
    const urlGuide = searchParams.get('guide');
    const urlTab = searchParams.get('tab');
    const hasUrlState = Boolean(urlSection || urlGuide || urlTab);
    const saved = hasUrlState ? {} : readSessionFallback();

    const section: StudioSection = isValidStudioSection(urlSection)
      ? urlSection
      : saved.section || 'overview';
    const guide = (urlGuide || saved.guide || defaultGuide).trim() || defaultGuide;
    const tab = normalizeSubTabForSection(section, urlTab || saved.tab || '');
    return { section, guide, tab };
  };

  const [nav, setNav] = useState<PersistedNavState>(resolveInitial);

  // Sync URL query params and sessionStorage whenever nav changes
  useEffect(() => {
    writeSessionFallback(nav);
    const currentSection = searchParams.get('section') || '';
    const currentGuide = searchParams.get('guide') || '';
    const currentTab = searchParams.get('tab') || '';

    if (
      currentSection === nav.section &&
      currentGuide === nav.guide &&
      currentTab === nav.tab
    ) {
      return;
    }

    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('section', nav.section);
    nextParams.set('guide', nav.guide);
    if (nav.tab) {
      nextParams.set('tab', nav.tab);
    } else {
      nextParams.delete('tab');
    }
    setSearchParams(nextParams, { replace: true });
  }, [nav, searchParams, setSearchParams]);

  const applyNav = useCallback(
    (patch: { section?: StudioSection; guide?: string; tab?: string }) => {
      setNav((prev) => {
        const nextSection = patch.section ?? prev.section;
        const nextGuide = patch.guide ?? prev.guide;
        const rawTab =
          patch.tab !== undefined
            ? patch.tab
            : patch.section && patch.section !== prev.section
              ? ''
              : prev.tab;
        const nextTab = normalizeSubTabForSection(nextSection, rawTab);
        return {
          section: nextSection,
          guide: nextGuide,
          tab: nextTab,
        };
      });
    },
    []
  );

  const currentStudioUrl = buildChatbotStudioUrl({
    section: nav.section,
    guide: nav.guide,
    tab: nav.tab || undefined,
  });

  return {
    section: nav.section,
    selectedGuide: nav.guide,
    subTab: nav.tab,
    currentStudioUrl,
    applyNav,
  };
}
