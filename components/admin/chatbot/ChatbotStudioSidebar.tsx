import React, { useMemo, useState } from 'react';
import {
  Activity,
  BookOpen,
  Cpu,
  FileCode2,
  GitBranch,
  GripVertical,
  Layers,
  LayoutDashboard,
  Plus,
  Search,
  Sliders,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import AstrologerAvatar from '../../app/AstrologerAvatar';
import {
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
  isReorderable?: boolean;
  isCustom?: boolean;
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
  onAddAstrologer?: () => void;
  onReorderGuides?: (fromSlug: string, toSlug: string) => void;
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
  onAddAstrologer,
  onReorderGuides,
  dirtyScopes,
  onCloseMobile,
}) => {
  const [query, setQuery] = useState('');
  const [draggedSlug, setDraggedSlug] = useState<string | null>(null);
  const [dragOverSlug, setDragOverSlug] = useState<string | null>(null);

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

  const { councilGuides, engineGuides } = useMemo(() => {
    const matchesQuery = (g: SidebarGuideItem) => {
      if (!q) return true;
      return (
        g.displayName.toLowerCase().includes(q) ||
        g.slug.toLowerCase().includes(q) ||
        g.subtitle.toLowerCase().includes(q)
      );
    };
    const council: SidebarGuideItem[] = [];
    const engine: SidebarGuideItem[] = [];
    for (const g of guides) {
      if (!matchesQuery(g)) continue;
      if (g.pillar === 'council') {
        council.push(g);
      } else {
        engine.push(g);
      }
    }
    return { councilGuides: council, engineGuides: engine };
  }, [guides, q]);

  const canDragGuides = Boolean(onReorderGuides && !q && councilGuides.length > 1);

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

  const renderGuideRow = (guide: SidebarGuideItem, draggable: boolean) => {
    const isActive = activeSection === 'guides' && selectedGuide === guide.slug;
    const isDirtyGuide = Boolean(dirtyScopes?.guide && selectedGuide === guide.slug);
    const isDropTarget = dragOverSlug === guide.slug && draggedSlug !== guide.slug;

    return (
      <div
        key={guide.slug}
        draggable={draggable}
        onDragStart={(e) => {
          if (!draggable) return;
          setDraggedSlug(guide.slug);
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/plain', guide.slug);
        }}
        onDragOver={(e) => {
          if (!draggable || !draggedSlug || draggedSlug === guide.slug) return;
          e.preventDefault();
          e.dataTransfer.dropEffect = 'move';
          if (dragOverSlug !== guide.slug) setDragOverSlug(guide.slug);
        }}
        onDragLeave={() => {
          if (dragOverSlug === guide.slug) setDragOverSlug(null);
        }}
        onDrop={(e) => {
          if (!draggable) return;
          e.preventDefault();
          const from = draggedSlug || e.dataTransfer.getData('text/plain');
          if (from && from !== guide.slug && onReorderGuides) {
            onReorderGuides(from, guide.slug);
          }
          setDraggedSlug(null);
          setDragOverSlug(null);
        }}
        onDragEnd={() => {
          setDraggedSlug(null);
          setDragOverSlug(null);
        }}
        className={`rounded-xl transition-all ${
          isDropTarget ? 'ring-2 ring-[#B8965A] bg-[#B8965A]/15' : ''
        } ${draggedSlug === guide.slug ? 'opacity-50' : ''}`}
      >
        <button
          type="button"
          onClick={() => {
            onSelectGuide(guide.slug);
            onCloseMobile?.();
          }}
          className={`w-full flex items-center justify-between gap-1.5 rounded-xl px-2 py-1.5 text-left transition-colors cursor-pointer ${
            isActive
              ? 'bg-[#4A453D] text-[#FAF7F2]'
              : 'text-[#3D3830] hover:bg-[#EAE3D7]'
          }`}
        >
          <span className="flex items-center gap-1.5 min-w-0">
            {draggable && (
              <span
                title="Drag to reorder dropdown"
                className={`shrink-0 cursor-grab active:cursor-grabbing ${
                  isActive ? 'text-[#FAF7F2]/60' : 'text-[#8B8275]/75 hover:text-[#3D3830]'
                }`}
              >
                <GripVertical className="h-3.5 w-3.5" />
              </span>
            )}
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
              {guide.isCustomized ? (
                <span
                  className={`block text-[10px] truncate leading-tight ${
                    isActive ? 'text-[#EAE3D7]/85' : 'text-[#8B6A2F]'
                  }`}
                >
                  Customized
                </span>
              ) : guide.isCustom ? (
                <span
                  className={`block text-[10px] truncate leading-tight ${
                    isActive ? 'text-[#EAE3D7]/85' : 'text-[#8B8275]'
                  }`}
                >
                  Custom
                </span>
              ) : null}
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
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full min-h-0 bg-[#F1ECE3] text-[#3D3830]">
      {/* Fixed Top Search */}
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
            className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] pl-9 pr-8 py-2 text-xs text-[#3D3830] placeholder:text-[#8B8275] focus:border-[#3D3830]/40 focus:outline-none"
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
      <div className="flex-1 min-h-0 overflow-y-auto px-2.5 py-3 space-y-4">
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

          <div className="pt-2 space-y-2">
            <div className="flex items-center justify-between gap-2 px-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#8B8275]">
                Astrologers
              </span>
              <span className="font-mono text-[10px] tabular-nums text-[#8B8275]">
                {guides.filter((g) => g.pillar === 'council').length}
              </span>
            </div>

            {onAddAstrologer && (
              <button
                type="button"
                onClick={() => {
                  onAddAstrologer();
                  onCloseMobile?.();
                }}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#4A453D] px-3 py-2 text-xs font-bold text-[#FAF7F2] hover:bg-[#38342E] transition-colors cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Astrologer</span>
              </button>
            )}

            {councilGuides.length > 0 && (
              <div className="space-y-0.5">
                {canDragGuides && (
                  <p className="px-2 pb-0.5 text-[10px] text-[#8B8275]">
                    Drag to reorder chat dropdown
                  </p>
                )}
                {councilGuides.map((guide) => renderGuideRow(guide, canDragGuides))}
              </div>
            )}

            {engineGuides.length > 0 && (
              <div className="pt-1.5 space-y-0.5">
                <p className="px-2 pb-0.5 text-[10px] font-semibold text-[#8B7355]">
                  Engine Guides
                </p>
                {engineGuides.map((guide) => renderGuideRow(guide, false))}
              </div>
            )}
          </div>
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
          councilGuides.length === 0 &&
          engineGuides.length === 0 &&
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
