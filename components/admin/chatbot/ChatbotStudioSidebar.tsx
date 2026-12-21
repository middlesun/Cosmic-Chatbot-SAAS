import React, { useMemo, useState } from 'react';
import {
  Activity,
  BookOpen,
  Cpu,
  FileCode2,
  GitBranch,
  Layers,
  LayoutDashboard,
  Search,
  Sliders,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import AstrologerAvatar from '../../app/AstrologerAvatar';
import {
  GUIDE_GROUPS,
  STUDIO_NAV_GROUPS,
  STUDIO_NAV_ITEMS,
  type StudioSection,
} from './chatbotStudioTypes';

export interface SidebarGuideItem {
  slug: string;
  displayName: string;
  subtitle: string;
  pillar: 'council' | 'companion' | 'clarity';
  avatarUrl?: string | null;
  isActive: boolean;
  isCustomized: boolean;
}

const SECTION_ICONS: Record<StudioSection, React.ComponentType<{ className?: string }>> = {
  overview: LayoutDashboard,
  guides: Sparkles,
  core_execution: Layers,
  specialists: Wrench,
  routing: GitBranch,
  models: Cpu,
  defaults_ordering: Sliders,
  chat_utilities: Sparkles,
  playbooks: BookOpen,
  engine_legacy: FileCode2,
  diagnostics: Activity,
};

export interface ChatbotStudioSidebarProps {
  activeSection: StudioSection;
  selectedGuide: string;
  guides: SidebarGuideItem[];
  onSelectSection: (section: StudioSection) => void;
  onSelectGuide: (guideSlug: string) => void;
  dirtyScopes?: {
    guide: boolean;
    global: boolean;
    suggestions: boolean;
    engine: boolean;
  };
  onCloseMobile?: () => void;
}

export const ChatbotStudioSidebar: React.FC<ChatbotStudioSidebarProps> = ({
  activeSection,
  selectedGuide,
  guides,
  onSelectSection,
  onSelectGuide,
  dirtyScopes,
  onCloseMobile,
}) => {
  const [query, setQuery] = useState('');

  const q = query.trim().toLowerCase();

  const filteredSectionsByGroup = useMemo(() => {
    const result = new Map<string, typeof STUDIO_NAV_ITEMS>();
    for (const grp of STUDIO_NAV_GROUPS) {
      const items = STUDIO_NAV_ITEMS.filter((item) => {
        if (item.group !== grp.id) return false;
        // Guides are listed directly as selectable rows below workspace group header
        if (item.key === 'guides') return false;
        if (!q) return true;
        return (
          item.label.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.key.toLowerCase().includes(q)
        );
      });
      result.set(grp.id, items);
    }
    return result;
  }, [q]);

  const guidesBySlug = useMemo(() => {
    const map = new Map<string, SidebarGuideItem>();
    for (const g of guides) map.set(g.slug, g);
    return map;
  }, [guides]);

  const groupedGuides = useMemo(() => {
    const matchedGroups: Array<{ id: string; label: string; items: SidebarGuideItem[] }> = [];
    const seen = new Set<string>();

    for (const grp of GUIDE_GROUPS) {
      const items = grp.slugs
        .map((s) => guidesBySlug.get(s))
        .filter((g): g is SidebarGuideItem => {
          if (!g) return false;
          seen.add(g.slug);
          if (!q) return true;
          return (
            g.displayName.toLowerCase().includes(q) ||
            g.slug.toLowerCase().includes(q) ||
            g.subtitle.toLowerCase().includes(q) ||
            grp.label.toLowerCase().includes(q)
          );
        });
      if (items.length > 0) {
        matchedGroups.push({ id: grp.id, label: grp.label, items });
      }
    }

    const extras = guides.filter((g) => {
      if (seen.has(g.slug)) return false;
      if (!q) return true;
      return (
        g.displayName.toLowerCase().includes(q) ||
        g.slug.toLowerCase().includes(q) ||
        g.subtitle.toLowerCase().includes(q)
      );
    });
    if (extras.length > 0) {
      matchedGroups.push({ id: 'other', label: 'Other Guides', items: extras });
    }

    return matchedGroups;
  }, [guides, guidesBySlug, q]);

  const sectionHasDirtyDot = (section: StudioSection): boolean => {
    if (!dirtyScopes) return false;
    if (
      section === 'core_execution' ||
      section === 'specialists' ||
      section === 'routing' ||
      section === 'defaults_ordering'
    ) {
      return dirtyScopes.global;
    }
    if (section === 'chat_utilities') return dirtyScopes.suggestions;
    if (section === 'engine_legacy') return dirtyScopes.engine;
    return false;
  };

  return (
    <div className="flex flex-col h-full bg-[#F1ECE3] text-[#3D3830]">
      {/* Top Search */}
      <div className="p-3.5 border-b border-[#3D3830]/12 bg-[#EAE3D7]/60 shrink-0 space-y-2.5">
        <div className="flex items-center justify-between gap-2 md:hidden">
          <span className="text-xs font-bold uppercase tracking-wider text-[#3D3830]">
            Chatbot Studio
          </span>
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close studio navigation"
              className="p-1.5 rounded-lg text-[#5C5449] hover:bg-[#EAE3D7] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="relative">
          <Search className="h-3.5 w-3.5 text-[#8B8275] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search guides or views..."
            className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] pl-8.5 pr-7 py-2 text-xs text-[#3D3830] placeholder:text-[#8B8275] focus:border-[#3D3830]/40 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8B8275] hover:text-[#3D3830] cursor-pointer"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Navigation Groups */}
      <div className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4">
        {/* WORKSPACE: Overview + Grouped Guides Roster */}
        <div className="space-y-1.5">
          <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-[#8B8275]">
            Workspace
          </p>
          {(filteredSectionsByGroup.get('workspace') || []).map((item) => {
            const Icon = SECTION_ICONS[item.key];
            const isActive = activeSection === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  onSelectSection(item.key);
                  onCloseMobile?.();
                }}
                className={`w-full flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs transition-colors text-left cursor-pointer ${
                  isActive
                    ? 'bg-[#4A453D] text-[#FAF7F2] font-bold'
                    : 'text-[#3D3830] font-semibold hover:bg-[#EAE3D7]'
                }`}
              >
                <span className="inline-flex items-center gap-2 min-w-0">
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
              </button>
            );
          })}

          {groupedGuides.length > 0 && (
            <div className="pt-1.5 space-y-2.5">
              <div className="flex items-center justify-between px-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#8B8275]">
                  Guides / Practitioners
                </span>
                <span className="font-mono text-[10px] tabular-nums text-[#8B8275]">
                  {guides.length}
                </span>
              </div>

              {groupedGuides.map((group) => (
                <div key={group.id} className="space-y-0.5">
                  <p className="px-2 pb-0.5 text-[10px] font-semibold text-[#8B7355]">
                    {group.label}
                  </p>
                  {group.items.map((guide) => {
                    const isActive = activeSection === 'guides' && selectedGuide === guide.slug;
                    const isDirtyGuide = Boolean(dirtyScopes?.guide && selectedGuide === guide.slug);
                    return (
                      <button
                        key={guide.slug}
                        type="button"
                        onClick={() => {
                          onSelectGuide(guide.slug);
                          onCloseMobile?.();
                        }}
                        className={`w-full flex items-center justify-between gap-2 rounded-xl px-2 py-1.5 text-left transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-[#4A453D] text-[#FAF7F2]'
                            : 'text-[#3D3830] hover:bg-[#EAE3D7]'
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <AstrologerAvatar
                            name={guide.displayName}
                            slug={guide.slug}
                            avatarUrl={guide.avatarUrl}
                            size="2xs"
                          />
                          <span className="min-w-0">
                            <span
                              className={`block text-xs truncate leading-tight ${
                                isActive ? 'font-bold text-[#FAF7F2]' : 'font-semibold text-[#3D3830]'
                              }`}
                            >
                              {guide.displayName}
                            </span>
                            {guide.isCustomized && (
                              <span
                                className={`block text-[10px] truncate leading-tight ${
                                  isActive ? 'text-[#EAE3D7]/85' : 'text-[#8B6A2F]'
                                }`}
                              >
                                Customized
                              </span>
                            )}
                          </span>
                        </span>

                        <span className="flex items-center gap-1.5 shrink-0">
                          {isDirtyGuide && (
                            <span
                              title="Unsaved guide changes"
                              className="h-2 w-2 rounded-full bg-[#B8965A]"
                            />
                          )}
                          <span
                            title={guide.isActive ? 'Active in Chat' : 'Hidden'}
                            className={`h-2 w-2 rounded-full ${
                              guide.isActive
                                ? isActive
                                  ? 'bg-[#6ED4A0]'
                                  : 'bg-[#2D6A4F]'
                                : isActive
                                  ? 'bg-[#FAF7F2]/40'
                                  : 'bg-[#3D3830]/25'
                            }`}
                          />
                        </span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* INTELLIGENCE, EXPERIENCE, ASSETS & DIAGNOSTICS */}
        {STUDIO_NAV_GROUPS.filter((g) => g.id !== 'workspace').map((grp) => {
          const items = filteredSectionsByGroup.get(grp.id) || [];
          if (items.length === 0) return null;
          return (
            <div key={grp.id} className="space-y-1 pt-2 border-t border-[#3D3830]/10">
              <p className="px-2 pb-0.5 text-[10px] font-bold uppercase tracking-wider text-[#8B8275]">
                {grp.label}
              </p>
              {items.map((item) => {
                const Icon = SECTION_ICONS[item.key];
                const isActive = activeSection === item.key;
                const dirty = sectionHasDirtyDot(item.key);
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      onSelectSection(item.key);
                      onCloseMobile?.();
                    }}
                    className={`w-full flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs transition-colors text-left cursor-pointer ${
                      isActive
                        ? 'bg-[#4A453D] text-[#FAF7F2] font-bold'
                        : 'text-[#3D3830] font-semibold hover:bg-[#EAE3D7]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {dirty && (
                      <span
                        title="Unsaved changes"
                        className="h-2 w-2 rounded-full bg-[#B8965A] shrink-0"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          );
        })}

        {q &&
          groupedGuides.length === 0 &&
          Array.from(filteredSectionsByGroup.values()).every((arr) => arr.length === 0) && (
            <p className="px-2 py-4 text-center text-xs text-[#8B8275]">
              No guides or sections match &ldquo;{query}&rdquo;.
            </p>
          )}
      </div>
    </div>
  );
};

export default ChatbotStudioSidebar;
