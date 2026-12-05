import React, { useEffect } from 'react';
import { MessageCircle, Sparkles, X } from 'lucide-react';
import CompanionAvatar from './CompanionAvatar';
import {
  COMPANION_LABEL_SINGULAR,
  type PublicCompanionCard,
} from './chatTypes';

interface CompanionProfileSheetProps {
  companion: PublicCompanionCard | null;
  isOpen: boolean;
  onClose: () => void;
  onStartChat: (
    companion: PublicCompanionCard,
    options?: { forceNew?: boolean }
  ) => void;
}

const CompanionProfileSheet: React.FC<CompanionProfileSheetProps> = ({
  companion,
  isOpen,
  onClose,
  onStartChat,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !companion) return null;

  const hasHistory = Boolean(companion.last_conversation_id);
  const expertiseList = [
    companion.primary_expertise,
    ...(companion.secondary_expertise || []),
  ].filter(
    (item, idx, arr) =>
      typeof item === 'string' &&
      item.trim().length > 0 &&
      arr.findIndex((other) => other.toLowerCase() === item.toLowerCase()) === idx
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#3D3830]/40 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="companion-profile-sheet-title"
    >
      <div
        className="w-full sm:max-w-lg max-h-[90dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-[#3D3830]/15 bg-[#FDFBF7] text-[#3D3830] shadow-xl p-5 sm:p-7 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3.5 min-w-0">
            <CompanionAvatar
              name={companion.name}
              avatarUrl={companion.avatar_url}
              palette={companion.monogram_palette}
              size="lg"
              shape="circle"
            />
            <div className="min-w-0 space-y-1">
              <div className="flex items-baseline gap-2 flex-wrap">
                <h2
                  id="companion-profile-sheet-title"
                  className="font-['Cormorant_Garamond',serif] text-2xl font-semibold text-[#3D3830] leading-tight"
                >
                  {companion.name}
                </h2>
                {typeof companion.age === 'number' && companion.age > 0 && (
                  <span className="text-xs font-['DM_Sans',sans-serif] tabular-nums text-[#8B8275]">
                    {companion.age}
                  </span>
                )}
              </div>
              <p className="text-xs text-[#8B8275]">
                {companion.card_subtitle ||
                  companion.primary_expertise ||
                  COMPANION_LABEL_SINGULAR}
              </p>
              {companion.tagline && (
                <p className="text-xs font-medium text-[#5C5449] leading-relaxed">
                  {companion.tagline}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile"
            className="h-9 w-9 shrink-0 rounded-full flex items-center justify-center text-[#8B8275] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {(companion.full_bio || companion.short_bio) && (
          <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-4 space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8B8275]">
              About {companion.name}
            </p>
            <p className="text-xs sm:text-sm text-[#5C5449] leading-relaxed whitespace-pre-line">
              {companion.full_bio || companion.short_bio}
            </p>
          </div>
        )}

        {companion.how_conversations_feel && (
          <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-4 space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8B8275] flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-[#B8965A]" />
              <span>How Conversations Feel</span>
            </p>
            <p className="text-xs sm:text-sm text-[#5C5449] leading-relaxed">
              {companion.how_conversations_feel}
            </p>
          </div>
        )}

        {expertiseList.length > 0 && (
          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8B8275]">
              Areas of Focus
            </p>
            <div className="flex flex-wrap gap-1.5">
              {expertiseList.map((item) => (
                <span
                  key={item}
                  className="inline-flex items-center rounded-xl border border-[#3D3830]/10 bg-[#F1ECE3] px-2.5 py-1 text-xs text-[#5C5449]"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
        )}

        {companion.cultural_fluency && (
          <p className="text-xs text-[#8B8275] leading-relaxed">
            <span className="font-medium text-[#5C5449]">Perspective:</span>{' '}
            {companion.cultural_fluency}
          </p>
        )}

        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 pt-2 border-t border-[#3D3830]/10">
          {hasHistory && (
            <button
              type="button"
              onClick={() => onStartChat(companion, { forceNew: true })}
              className="min-h-[42px] rounded-full border border-[#3D3830]/15 bg-[#F5F1EA] px-4 py-2 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#EBE4D8] transition-colors cursor-pointer"
            >
              Start new chat
            </button>
          )}
          <button
            type="button"
            onClick={() => onStartChat(companion)}
            className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-full bg-[#4A453D] px-5 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors cursor-pointer"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            <span>{hasHistory ? `Continue with ${companion.name}` : `Chat with ${companion.name}`}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default CompanionProfileSheet;
