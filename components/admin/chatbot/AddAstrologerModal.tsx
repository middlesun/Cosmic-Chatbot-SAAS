import React, { useEffect, useState } from 'react';
import { Loader2, Plus, X } from 'lucide-react';
import CustomSelect from '../../app/CustomSelect';

export interface AddAstrologerModalProps {
  isOpen: boolean;
  modelOptions: Array<{ value: string; label: string; description?: string }>;
  onClose: () => void;
  onCreate: (payload: {
    display_name: string;
    slug: string;
    subtitle: string;
    prompt_body: string;
    model_id: string | null;
    is_active: boolean;
  }) => Promise<void>;
}

const RESERVED_SLUGS = new Set([
  'companion',
  'clarity',
  'admin',
  'system',
  'default',
  '__proto__',
  'constructor',
  'prototype',
]);

function slugifyName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .replace(/^[^a-z]+/, '')
    .slice(0, 64);
}

export const AddAstrologerModal: React.FC<AddAstrologerModalProps> = ({
  isOpen,
  modelOptions,
  onClose,
  onCreate,
}) => {
  const [displayName, setDisplayName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugEditedManually, setSlugEditedManually] = useState(false);
  const [subtitle, setSubtitle] = useState('');
  const [promptBody, setPromptBody] = useState('');
  const [modelId, setModelId] = useState('__inherit__');
  const [isActive, setIsActive] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setDisplayName('');
    setSlug('');
    setSlugEditedManually(false);
    setSubtitle('');
    setPromptBody('');
    setModelId('__inherit__');
    setIsActive(true);
    setSubmitting(false);
    setError(null);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, submitting, onClose]);

  if (!isOpen) return null;

  const handleNameChange = (value: string) => {
    setDisplayName(value);
    if (!slugEditedManually) {
      setSlug(slugifyName(value));
    }
    if (error) setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = displayName.trim();
    const cleanSlug = slug.trim().toLowerCase();

    if (!cleanName) {
      setError('Please enter an astrologer name.');
      return;
    }
    if (!/^[a-z][a-z0-9_]{1,63}$/.test(cleanSlug)) {
      setError(
        'Slug must start with a letter and contain only lowercase letters, numbers, or underscores (2–64 characters).'
      );
      return;
    }
    if (RESERVED_SLUGS.has(cleanSlug)) {
      setError(`"${cleanSlug}" is a reserved system slug. Please choose a different slug.`);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await onCreate({
        display_name: cleanName,
        slug: cleanSlug,
        subtitle: subtitle.trim(),
        prompt_body:
          promptBody.trim() ||
          `You are ${cleanName}, an astrology practitioner on CosmicCouncil.\nOffer calm, grounded, non-fatalistic guidance rooted strictly in the provided birth chart and timing context.`,
        model_id: modelId === '__inherit__' ? null : modelId,
        is_active: isActive,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add astrologer.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1F2229]/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-astrologer-title"
    >
      <div className="w-full max-w-xl rounded-3xl border border-[#3D3830]/18 bg-[#FDFBF7] shadow-2xl overflow-hidden flex flex-col max-h-[90dvh]">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 bg-[#E8E0D2] border-b border-[#3D3830]/12 px-5 py-4 shrink-0">
          <div>
            <h3
              id="add-astrologer-title"
              className="font-cc-display text-xl font-medium text-[#3D3830]"
            >
              Add New Astrologer
            </h3>
            <p className="text-xs text-[#5C5449] mt-0.5">
              Creates a practitioner entry and appends it to the front-end Chat dropdown order.
            </p>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-xl text-[#5C5449] hover:bg-[#EAE3D7] hover:text-[#3D3830] disabled:opacity-40 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={(e) => void handleSubmit(e)} className="flex-1 overflow-y-auto p-5 space-y-4">
          {error && (
            <div className="rounded-xl border border-[#7A3E36]/30 bg-[#7A3E36]/8 px-3.5 py-2.5 text-xs text-[#7A3E36]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-[#3D3830]">
                Display Name <span className="text-[#7A3E36]">*</span>
              </span>
              <input
                type="text"
                required
                autoFocus
                maxLength={80}
                value={displayName}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="e.g. Nadi Astrologer"
                className="w-full rounded-xl border border-[#3D3830]/18 bg-[#FAF7F2] px-3.5 py-2 text-sm text-[#3D3830] placeholder:text-[#8B8275] focus:border-[#3D3830]/45 focus:outline-none"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-[#3D3830]">
                Slug (ID) <span className="text-[#7A3E36]">*</span>
              </span>
              <input
                type="text"
                required
                maxLength={64}
                value={slug}
                onChange={(e) => {
                  setSlugEditedManually(true);
                  setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '_'));
                  if (error) setError(null);
                }}
                placeholder="e.g. nadi_astrologer"
                className="w-full rounded-xl border border-[#3D3830]/18 bg-[#FAF7F2] px-3.5 py-2 font-mono text-xs text-[#3D3830] placeholder:text-[#8B8275] focus:border-[#3D3830]/45 focus:outline-none"
              />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-bold text-[#3D3830]">Subtitle / Specialty</span>
            <input
              type="text"
              maxLength={260}
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="e.g. Bhrigu Nandi Nadi transit timing & karmic combinations"
              className="w-full rounded-xl border border-[#3D3830]/18 bg-[#FAF7F2] px-3.5 py-2 text-sm text-[#3D3830] placeholder:text-[#8B8275] focus:border-[#3D3830]/45 focus:outline-none"
            />
          </label>

          <div className="space-y-1.5">
            <span className="text-xs font-bold text-[#3D3830]">OpenRouter Model Override</span>
            <CustomSelect
              value={modelId}
              onChange={setModelId}
              ariaLabel="Select OpenRouter model override"
              surface="canvas"
              className="w-full"
              options={modelOptions}
            />
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-bold text-[#3D3830]">Initial System Prompt</span>
            <textarea
              rows={5}
              value={promptBody}
              onChange={(e) => setPromptBody(e.target.value)}
              placeholder="Optional — leave blank to start with a calm, grounded default template you can edit right away."
              className="w-full rounded-2xl border border-[#3D3830]/18 bg-[#FAF7F2] p-3 font-mono text-xs leading-relaxed text-[#3D3830] placeholder:text-[#8B8275] focus:border-[#3D3830]/45 focus:outline-none resize-y"
            />
          </label>

          <label className="flex items-center justify-between gap-3 rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] px-4 py-3 cursor-pointer">
            <div>
              <p className="text-xs font-bold text-[#3D3830]">Visible in Chat Dropdown Immediately</p>
              <p className="text-[11px] text-[#5C5449]">
                Turn off if you want to finish configuring the prompt before showing it to users.
              </p>
            </div>
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 accent-[#4A453D] cursor-pointer"
            />
          </label>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#3D3830]/10">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="rounded-full border border-[#3D3830]/18 bg-[#FDFBF7] px-4 py-2 text-xs font-semibold text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] disabled:opacity-40 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-5 py-2 text-xs font-bold text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-50 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Adding...</span>
                </>
              ) : (
                <>
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Astrologer</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddAstrologerModal;
