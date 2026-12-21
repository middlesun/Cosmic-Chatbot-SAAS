import React from 'react';
import { AlertTriangle, Save, Trash2, X } from 'lucide-react';
import { DIRTY_SCOPE_LABELS, type DirtyScope } from './chatbotStudioTypes';

export interface UnsavedChangesModalProps {
  isOpen: boolean;
  dirtyScopes: DirtyScope[];
  targetLabel?: string;
  saving?: boolean;
  onSaveAndContinue: () => void;
  onDiscardAndContinue: () => void;
  onCancel: () => void;
}

export const UnsavedChangesModal: React.FC<UnsavedChangesModalProps> = ({
  isOpen,
  dirtyScopes,
  targetLabel,
  saving = false,
  onSaveAndContinue,
  onDiscardAndContinue,
  onCancel,
}) => {
  if (!isOpen) return null;

  const scopeList = dirtyScopes.map((s) => DIRTY_SCOPE_LABELS[s]).join(', ');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F2229]/55 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="unsaved-changes-title"
    >
      <div className="w-full max-w-md rounded-3xl border border-[#3D3830]/18 bg-[#FAF7F2] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-3 bg-[#E8E0D2] border-b border-[#3D3830]/12 px-5 py-3.5">
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="h-4 w-4 text-[#8B6A2F] shrink-0" />
            <h3
              id="unsaved-changes-title"
              className="text-sm font-bold text-[#3D3830] truncate"
            >
              Unsaved changes
            </h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            aria-label="Cancel navigation"
            className="p-1 rounded-lg text-[#5C5449] hover:bg-[#FDFBF7]/70 cursor-pointer disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-xs text-[#5C5449] leading-relaxed">
            You have unsaved edits in{' '}
            <strong className="text-[#3D3830]">{scopeList || 'this view'}</strong>
            {targetLabel ? (
              <>
                {' '}
                before switching to <strong className="text-[#3D3830]">{targetLabel}</strong>
              </>
            ) : null}
            . Save them now or discard them to continue?
          </p>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            <button
              type="button"
              disabled={saving}
              onClick={onCancel}
              className="rounded-full border border-[#3D3830]/18 bg-[#FDFBF7] px-4 py-2 text-xs font-semibold text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={onDiscardAndContinue}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#7A3E36]/30 bg-[#7A3E36]/10 px-4 py-2 text-xs font-semibold text-[#7A3E36] hover:bg-[#7A3E36]/18 transition-colors cursor-pointer disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Discard &amp; Continue</span>
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={onSaveAndContinue}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-4 py-2 text-xs font-semibold text-[#FAF7F2] hover:bg-[#38342E] transition-colors cursor-pointer disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{saving ? 'Saving...' : 'Save & Continue'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UnsavedChangesModal;
