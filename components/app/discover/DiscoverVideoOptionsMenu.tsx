import React, { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Check,
  ExternalLink,
  Heart,
  MessageSquare,
  MoreVertical,
  Share2,
  ShieldAlert,
  X,
} from 'lucide-react';
import {
  buildAskCouncilVideoPrompt,
  type KnowledgeSeekerVideoCard,
} from './discoverTypes';

interface DiscoverVideoOptionsMenuProps {
  video: KnowledgeSeekerVideoCard;
  profileId: string | null;
  isAdmin: boolean;
  isPreviewMode: boolean;
  onToggleCollection: (
    videoId: string,
    collectionType: 'watch_later' | 'favourite',
    currentlyActive: boolean
  ) => void;
  onExploreLibrary: (librarySlug: string) => void;
  onAskCouncil: (prompt: string) => void;
  onShare: (video: KnowledgeSeekerVideoCard) => void;
  onInspectVideo?: (video: KnowledgeSeekerVideoCard) => void;
}

const DiscoverVideoOptionsMenu: React.FC<DiscoverVideoOptionsMenuProps> = ({
  video,
  isAdmin,
  isPreviewMode,
  onToggleCollection,
  onExploreLibrary,
  onAskCouncil,
  onShare,
  onInspectVideo,
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const youtubeUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(video.youtubeVideoId)}`;

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
        aria-label={`More options for ${video.title}`}
        aria-expanded={open}
        className="p-2 -mr-1.5 rounded-full text-[#8B8275] hover:text-[#3D3830] hover:bg-[#EAE3D7]/70 transition-colors cursor-pointer"
      >
        <MoreVertical className="h-4 w-4" />
      </button>

      {open && (
        <>
          {/* Mobile Bottom Sheet Backdrop */}
          <div
            className="fixed inset-0 z-40 bg-[#1F2229]/35 backdrop-blur-[1px] md:hidden"
            onClick={(e) => {
              e.stopPropagation();
              setOpen(false);
            }}
          />

          <div
            role="menu"
            onClick={(e) => e.stopPropagation()}
            className="fixed inset-x-0 bottom-0 z-50 rounded-t-3xl bg-[#FDFBF7] border-t border-[#3D3830]/15 shadow-2xl p-3 pb-6 md:pb-2 md:p-1.5 md:rounded-2xl md:border md:inset-x-auto md:bottom-auto md:absolute md:right-0 md:top-full md:mt-1 md:w-64"
          >
            <div className="flex items-center justify-between px-3 py-2 mb-1 border-b border-[#3D3830]/10 md:hidden">
              <span className="text-xs font-semibold text-[#3D3830] truncate pr-4">
                {video.title}
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close options"
                className="p-1 rounded-full text-[#8B8275] hover:text-[#3D3830]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onToggleCollection(video.id, 'watch_later', video.isWatchLater);
              }}
              className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
            >
              {video.isWatchLater ? (
                <Check className="h-4 w-4 text-[#2D6A4F] shrink-0" />
              ) : (
                <Bookmark className="h-4 w-4 text-[#8B7355] shrink-0" />
              )}
              <span>
                {video.isWatchLater ? 'Remove from Watch Later' : 'Save to Watch Later'}
              </span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onToggleCollection(video.id, 'favourite', video.isFavourite);
              }}
              className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
            >
              <Heart
                className={`h-4 w-4 shrink-0 ${
                  video.isFavourite ? 'text-[#7A3E36] fill-[#7A3E36]' : 'text-[#8B7355]'
                }`}
              />
              <span>
                {video.isFavourite ? 'Remove from Favourites' : 'Add to Favourites'}
              </span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onExploreLibrary(video.primaryLibrarySlug);
              }}
              className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
            >
              <BookOpen className="h-4 w-4 text-[#8B7355] shrink-0" />
              <span className="truncate">Explore: {video.primaryLibraryTitle}</span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onAskCouncil(buildAskCouncilVideoPrompt(video));
              }}
              className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
            >
              <MessageSquare className="h-4 w-4 text-[#8B7355] shrink-0" />
              <span>Ask CosmicCouncil</span>
            </button>

            <a
              href={youtubeUrl}
              target="_blank"
              rel="noopener noreferrer"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] transition-colors"
            >
              <ExternalLink className="h-4 w-4 text-[#8B7355] shrink-0" />
              <span>View original on YouTube</span>
            </a>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onShare(video);
              }}
              className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
            >
              <Share2 className="h-4 w-4 text-[#8B7355] shrink-0" />
              <span>Share link</span>
            </button>

            {isAdmin && !isPreviewMode && onInspectVideo && (
              <div className="mt-1 pt-1 border-t border-[#3D3830]/10">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setOpen(false);
                    onInspectVideo(video);
                  }}
                  className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-[#7A3E36] hover:bg-[#7A3E36]/10 transition-colors cursor-pointer"
                >
                  <ShieldAlert className="h-4 w-4 shrink-0" />
                  <span>Inspect / Fix Topic (Admin)</span>
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default DiscoverVideoOptionsMenu;
