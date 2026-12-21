import React, { useEffect } from 'react';
import { AlertTriangle, EyeOff, Loader2, Trash2, X } from 'lucide-react';

export interface DeleteAstrologerModalProps {
  isOpen: boolean;
  guideName: string;
  guideSlug: string;
  isBuiltIn: boolean;
  deleting: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: () => void;
}

export const DeleteAstrologerModal: React.FC<DeleteAstrologerModalProps> = ({
  isOpen,
  guideName,
  guideSlug,
  isBuiltIn,
  deleting,
  error,
  onClose,
  onConfirm,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !deleting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, deleting, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1F2229]/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-astrologer-title"
    >
      <div className="w-full max-w-md rounded-3xl border border-[#3D3830]/18 bg-[#FDFBF7] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-3 bg-[#E8E0D2] border-b border-[#3D3830]/12 px-5 py-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-[#7A3E36]" />
            <h3
              id="delete-astrologer-title"
              className="font-cc-display text-xl font-medium text-[#3D3830]"
            >
              {isBuiltIn ? 'Hide Built-in Astrologer?' : 'Delete Astrologer?'}
            </h3>
          </div>
          <button
            type="button"
            disabled={deleting}
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-xl text-[#5C5449] hover:bg-[#EAE3D7] disabled:opacity-40 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs text-[#5C5449] leading-relaxed">
          {error && (
            <div className="rounded-xl border border-[#7A3E36]/30 bg-[#7A3E36]/8 px-3.5 py-2.5 text-[#7A3E36]">
              {error}
            </div>
          )}

          {isBuiltIn ? (
            <p>
              <strong className="text-[#3D3830]">{guideName}</strong> (
              <span className="font-mono">{guideSlug}</span>) is a built-in guide backed by code
              defaults. To prevent automatic re-seeding or broken conversation history, removing it
              will set it to <strong>Hidden</strong> so it disappears from front-end user dropdowns
              while remaining recoverable anytime.
            </p>
          ) : (
            <p>
              This will permanently delete{' '}
              <strong className="text-[#3D3830]">{guideName}</strong> (
              <span className="font-mono">{guideSlug}</span>) from{' '}
              <span className="font-mono">system_prompts</span>, remove it from the dropdown order,
              and clear its guide overrides. This action cannot be undone.
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#3D3830]/10">
            <button
              type="button"
              disabled={deleting}
              onClick={onClose}
              className="rounded-full border border-[#3D3830]/18 bg-[#FDFBF7] px-4 py-2 text-xs font-semibold text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] disabled:opacity-40 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={onConfirm}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#7A3E36] px-4 py-2 text-xs font-bold text-[#FAF7F2] hover:bg-[#64322B] disabled:opacity-50 cursor-pointer"
            >
              {deleting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>{isBuiltIn ? 'Hiding...' : 'Deleting...'}</span>
                </>
              ) : isBuiltIn ? (
                <>
                  <EyeOff className="h-3.5 w-3.5" />
                  <span>Hide from Users</span>
                </>
              ) : (
                <>
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Delete Permanently</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DeleteAstrologerModal;
