import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronUp,
  Loader2,
  Plus,
  User,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import CustomSelect from '../app/CustomSelect';
import { DimensionalIconBadge } from './topicVisuals';
import type {
  InstantClarityProductDTO,
  InstantClarityTopicDTO,
  SimpleProfileOption,
} from './types';

function formatProfileLabel(p: SimpleProfileOption): string {
  const short = p.short_name?.trim();
  if (p.is_default) {
    return short ? `You (${short})` : `You — ${p.name}`;
  }
  return short && short.toLowerCase() !== p.name.toLowerCase() ? `${short} — ${p.name}` : p.name;
}

function formatTraditionLabel(mode: 'vedic' | 'western'): string {
  return mode === 'western' ? 'Western Astrology · Tropical' : 'Vedic Astrology · Lahiri';
}

const SHORT_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

function formatBirthDateDisplay(raw?: string | null): string {
  const trimmed = raw?.trim();
  if (!trimmed) return 'Not provided';
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
  if (match) {
    const year = Number(match[1]);
    const monthIdx = Number(match[2]) - 1;
    const day = Number(match[3]);
    if (monthIdx >= 0 && monthIdx < 12 && day >= 1 && day <= 31) {
      return `${day} ${SHORT_MONTHS[monthIdx]} ${year}`;
    }
  }
  return trimmed;
}

function formatBirthTimeDisplay(raw?: string | null): string {
  const trimmed = raw?.trim();
  if (!trimmed) return 'Not provided';
  const match = /^(\d{1,2}):(\d{2})(?::(\d{2}))?/.exec(trimmed);
  if (match) {
    const h24 = Number(match[1]);
    const mins = match[2];
    if (h24 >= 0 && h24 <= 23) {
      const period = h24 >= 12 ? 'PM' : 'AM';
      const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
      return `${h12}:${mins} ${period}`;
    }
  }
  return trimmed;
}

function formatBirthPlaceDisplay(profile: SimpleProfileOption | null): string {
  if (!profile) return 'Not provided';
  const parts = [profile.birth_city, profile.birth_state, profile.birth_country]
    .map((v) => (typeof v === 'string' ? v.trim() : ''))
    .filter(Boolean);
  const deduped: string[] = [];
  for (const part of parts) {
    if (!deduped.some((existing) => existing.toLowerCase() === part.toLowerCase())) {
      deduped.push(part);
    }
  }
  return deduped.length > 0 ? deduped.join(', ') : 'Not provided';
}

export interface PackageDetailSheetProps {
  product: InstantClarityProductDTO | null;
  topic: InstantClarityTopicDTO | null;
  mode: 'sheet' | 'inspector';
  onClose: () => void;
  // Auth / profile state
  isAuthenticated: boolean;
  effectivePreviewMode: boolean;
  profiles: SimpleProfileOption[];
  profilesLoading: boolean;
  primaryProfileId: string;
  onPrimaryProfileChange: (id: string) => void;
  partnerProfileId: string;
  onPartnerProfileChange: (id: string) => void;
  astrologyMode: 'vedic' | 'western';
  onAstrologyModeChange: (mode: 'vedic' | 'western') => void;
  // Optional context + intake answers
  contextText: string;
  onContextTextChange: (val: string) => void;
  intakeAnswers: Record<string, string | number | boolean>;
  onIntakeAnswerChange: (fieldId: string, val: string | number | boolean) => void;
  // Pricing & checkout state
  priceCreditsText: string;
  currencyEstimateText: string | null;
  creditsBalance: number;
  submitting: boolean;
  submitError: string | null;
  insufficientCredits: { required?: number; available?: number } | null;
  previewNotice: string | null;
  onSubmitOrder: () => void;
  onSignIn: () => void;
}

const PackageDetailSheet: React.FC<PackageDetailSheetProps> = ({
  product,
  topic,
  mode,
  onClose,
  isAuthenticated,
  effectivePreviewMode,
  profiles,
  profilesLoading,
  primaryProfileId,
  onPrimaryProfileChange,
  partnerProfileId,
  onPartnerProfileChange,
  astrologyMode,
  onAstrologyModeChange,
  contextText,
  onContextTextChange,
  intakeAnswers,
  onIntakeAnswerChange,
  priceCreditsText,
  currencyEstimateText,
  creditsBalance,
  submitting,
  submitError,
  insufficientCredits,
  previewNotice,
  onSubmitOrder,
  onSignIn,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [showContextInput, setShowContextInput] = useState(false);
  const [editingChartA, setEditingChartA] = useState(false);
  const [editingChartB, setEditingChartB] = useState(false);

  // Reset expansion state whenever switching to a different package
  useEffect(() => {
    setExpanded(false);
    setShowContextInput(Boolean(contextText.trim()));
    setEditingChartA(false);
    setEditingChartB(false);
  }, [product?.slug]);

  // Close mobile bottom sheet on Escape key + lock background scroll
  useEffect(() => {
    if (mode !== 'sheet' || !product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [mode, product, onClose]);

  if (!product) {
    if (mode === 'inspector') {
      return (
        <aside className="hidden lg:flex flex-col items-center justify-center rounded-[22px] border border-[#3D3830]/12 bg-[#FDFBF7] px-8 py-14 text-center min-h-[380px] shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_10px_28px_-14px_rgba(61,56,48,0.14)]">
          <div className="h-10 w-10 rounded-xl bg-[#F1ECE3] border border-[#3D3830]/10 flex items-center justify-center mb-3 text-[#8B8275]">
            <Plus className="h-4 w-4 rotate-45 opacity-60" />
          </div>
          <p className="text-sm font-medium text-[#3D3830]">Select an investigation</p>
          <p className="mt-1 text-xs text-[#8B8275] max-w-[26ch] leading-relaxed">
            Tap any package on the left to inspect its scope, deliverables, and order details.
          </p>
        </aside>
      );
    }
    return null;
  }

  const profileOptions = profiles.map((p) => ({
    value: p.id,
    label: formatProfileLabel(p),
  }));
  const primaryProfile = profiles.find((p) => p.id === primaryProfileId) || null;
  const partnerProfile = profiles.find((p) => p.id === partnerProfileId) || null;
  const sameSynastryProfile =
    product.requiresSynastry && Boolean(partnerProfileId) && partnerProfileId === primaryProfileId;

  const hasRequiredIntake =
    Array.isArray(product.intakeSchema) && product.intakeSchema.some((f) => f.required);
  const hasAnyIntake = Array.isArray(product.intakeSchema) && product.intakeSchema.length > 0;
  const deliverables = Array.isArray(product.deliverables) ? product.deliverables : [];
  const compactDeliverables = deliverables.slice(0, 3);
  const extraDeliverables = deliverables.slice(3);

  const canRevealFullScope = Boolean(
    product.aboutMarkdown?.trim() ||
      product.methodologyMarkdown?.trim() ||
      extraDeliverables.length > 0 ||
      product.importantNoteMarkdown?.trim()
  );

  const traditionLabel = formatTraditionLabel(astrologyMode);

  const bodyContent = (
    <div className="flex flex-col h-full min-h-0">
      {/* Header */}
      <div
        className={`flex items-start justify-between gap-3 shrink-0 ${
          mode === 'sheet' ? 'px-5 pt-1 pb-3' : 'px-5 pt-5 pb-3'
        }`}
      >
        <div className="min-w-0 space-y-2">
          <div className="flex items-center gap-2.5">
            <DimensionalIconBadge topic={topic} size="md" />
            <div className="min-w-0 text-xs text-[#8B8275] flex items-center gap-1.5">
              <span className="truncate">{topic?.name || product.topicName || 'Report'}</span>
              {product.requiresSynastry && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-[#5C5449]">
                    <Users className="h-3 w-3" />
                    Dual chart
                  </span>
                </>
              )}
            </div>
          </div>
          <h3 className="font-cc-display text-xl sm:text-[22px] font-semibold leading-tight tracking-[-0.02em] text-[#3D3830] [text-wrap:balance]">
            {product.name}
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close package details"
          className="h-9 w-9 rounded-full inline-flex items-center justify-center text-[#8B8275] hover:text-[#3D3830] hover:bg-[#3D3830]/6 transition-colors shrink-0 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div
        className={`flex-1 min-h-0 overflow-y-auto overscroll-contain space-y-4 ${
          mode === 'sheet' ? 'px-5 pb-4' : 'px-5 pb-4'
        }`}
      >
        {/* Concise summary */}
        <p className="text-[13.5px] leading-relaxed text-[#5C5449]">
          {product.shortDescription || product.customerQuestion}
        </p>

        {/* Deliverables */}
        {compactDeliverables.length > 0 && (
          <div className="border-t border-[#3D3830]/10 pt-3.5 space-y-2">
            <p className="text-xs font-semibold text-[#3D3830]">What you will discover</p>
            <ul className="space-y-1.5">
              {(expanded ? deliverables : compactDeliverables).map((item, idx) => (
                <li
                  key={item.id || `${product.slug}-del-${idx}`}
                  className="flex items-start gap-2.5 text-[13px] leading-snug text-[#5C5449]"
                >
                  <Check className="h-3.5 w-3.5 text-[#2D6A4F] shrink-0 mt-0.5" />
                  <span>
                    <span className="font-medium text-[#3D3830]">{item.title}</span>
                    {expanded && item.description ? (
                      <span className="block text-xs text-[#8B8275] mt-0.5 leading-relaxed">
                        {item.description}
                      </span>
                    ) : null}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Expandable full scope & methodology */}
        {canRevealFullScope && (
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B5733] hover:text-[#3D3830] transition-colors cursor-pointer py-1"
            >
              <span>{expanded ? 'Hide full investigation scope' : 'Full investigation scope'}</span>
              {expanded ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>

            {expanded && (
              <div className="space-y-3.5 rounded-2xl bg-[#F4EFE6]/70 border border-[#3D3830]/10 p-4 text-[12.5px] leading-relaxed text-[#5C5449]">
                {product.aboutMarkdown?.trim() && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold text-[#3D3830]">About this analysis</p>
                    <div className="space-y-2 [&_strong]:font-semibold [&_strong]:text-[#3D3830]">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {product.aboutMarkdown}
                      </ReactMarkdown>
                    </div>
                  </div>
                )}

                {product.methodologyMarkdown?.trim() && (
                  <div className="space-y-1.5 border-t border-[#3D3830]/8 pt-3">
                    <p className="text-xs font-semibold text-[#3D3830]">How we investigate</p>
                    <div className="space-y-2 [&_strong]:font-semibold [&_strong]:text-[#3D3830]">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {product.methodologyMarkdown}
                      </ReactMarkdown>
                    </div>
                  </div>
                )}

                {product.importantNoteMarkdown?.trim() && (
                  <div className="rounded-xl border border-[#B8965A]/30 bg-[#FBF6EB] px-3 py-2.5 text-xs text-[#5E4A24]">
                    <strong className="font-semibold text-[#3D3830]">Important: </strong>
                    {product.importantNoteMarkdown}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Intake fields (always shown if required, otherwise when expanded) */}
        {hasAnyIntake && (hasRequiredIntake || expanded) && (isAuthenticated || effectivePreviewMode) && (
          <div className="space-y-3 border-t border-[#3D3830]/10 pt-3.5">
            {product.intakeSchema.map((field) => {
              const val = intakeAnswers[field.id];
              return (
                <div key={field.id} className="space-y-1">
                  <label className="block text-xs font-medium text-[#3D3830]">
                    {field.label}
                    {field.required && <span className="text-[#7A3E36] ml-1">*</span>}
                  </label>
                  {field.type === 'select' ? (
                    <CustomSelect
                      value={typeof val === 'string' ? val : ''}
                      onChange={(nextVal) => onIntakeAnswerChange(field.id, nextVal)}
                      options={[
                        { value: '', label: field.placeholder || 'Select an option…' },
                        ...(field.options || []).map((opt) => ({ value: opt, label: opt })),
                      ]}
                    />
                  ) : field.type === 'textarea' ? (
                    <textarea
                      rows={2}
                      value={typeof val === 'string' ? val : ''}
                      onChange={(e) => onIntakeAnswerChange(field.id, e.target.value)}
                      placeholder={field.placeholder || ''}
                      className="w-full rounded-xl border border-[#3D3830]/16 bg-[#ECE6DB]/65 px-3 py-2 text-xs text-[#3D3830] placeholder:text-[#8B8275] shadow-[inset_0_1px_3px_rgba(61,56,48,0.08)] focus:outline-none focus:border-[#4A453D]/45 focus:bg-[#F5F1E8]"
                    />
                  ) : field.type === 'boolean' ? (
                    <label className="inline-flex items-center gap-2 text-xs text-[#5C5449] cursor-pointer py-1">
                      <input
                        type="checkbox"
                        checked={val === true}
                        onChange={(e) => onIntakeAnswerChange(field.id, e.target.checked)}
                        className="accent-[#4A453D] h-4 w-4"
                      />
                      <span>{field.placeholder || 'Yes'}</span>
                    </label>
                  ) : field.type === 'number' ? (
                    <input
                      type="number"
                      value={typeof val === 'number' || typeof val === 'string' ? val : ''}
                      onChange={(e) => onIntakeAnswerChange(field.id, e.target.value)}
                      placeholder={field.placeholder || ''}
                      className="w-full rounded-xl border border-[#3D3830]/16 bg-[#ECE6DB]/65 px-3 py-2 text-xs font-mono tabular-nums text-[#3D3830] shadow-[inset_0_1px_3px_rgba(61,56,48,0.08)] focus:outline-none focus:border-[#4A453D]/45"
                    />
                  ) : (
                    <input
                      type="text"
                      value={typeof val === 'string' ? val : ''}
                      onChange={(e) => onIntakeAnswerChange(field.id, e.target.value)}
                      placeholder={field.placeholder || ''}
                      className="w-full rounded-xl border border-[#3D3830]/16 bg-[#ECE6DB]/65 px-3 py-2 text-xs text-[#3D3830] shadow-[inset_0_1px_3px_rgba(61,56,48,0.08)] focus:outline-none focus:border-[#4A453D]/45"
                    />
                  )}
                  {field.help_text && (
                    <p className="text-[11px] text-[#8B8275]">{field.help_text}</p>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Optional personal context — genuinely collapsed by default */}
        <div className="border-t border-[#3D3830]/10 pt-3">
          {!showContextInput ? (
            <button
              type="button"
              onClick={() => setShowContextInput(true)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] transition-colors cursor-pointer py-1"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add personal context</span>
              <span className="font-normal text-[#8B8275]">· optional</span>
            </button>
          ) : (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-medium text-[#3D3830]">
                  Personal context <span className="font-normal text-[#8B8275]">· optional</span>
                </label>
                {!contextText.trim() && (
                  <button
                    type="button"
                    onClick={() => setShowContextInput(false)}
                    className="text-[11px] text-[#8B8275] hover:text-[#3D3830] cursor-pointer"
                  >
                    Hide
                  </button>
                )}
              </div>
              <textarea
                rows={3}
                value={contextText}
                onChange={(e) => onContextTextChange(e.target.value)}
                placeholder="Share anything specific about your situation, timeline, or question…"
                className="w-full rounded-xl border border-[#3D3830]/16 bg-[#ECE6DB]/70 px-3.5 py-2.5 text-[13px] leading-relaxed text-[#3D3830] placeholder:text-[#8B8275] shadow-[inset_0_1.5px_3px_rgba(61,56,48,0.1)] focus:outline-none focus:border-[#4A453D]/45 focus:bg-[#F5F1E8] transition-colors resize-y"
              />
            </div>
          )}
        </div>

        {/* Always-Visible Inline Confirm Birth Chart Profile Card */}
        <div
          className="rounded-2xl border border-[#3D3830]/14 bg-[#F7F2E9] p-3.5 space-y-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]"
          aria-label="Confirm Birth Chart Profile"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              {product.requiresSynastry ? (
                <Users className="h-4 w-4 text-[#8B7355] shrink-0" />
              ) : (
                <User className="h-4 w-4 text-[#8B7355] shrink-0" />
              )}
              <p className="text-xs font-semibold tracking-[-0.01em] text-[#3D3830] truncate">
                Confirm Birth Chart Profile
              </p>
            </div>
            <span className="text-[11px] font-medium text-[#8B8275] shrink-0">
              {product.requiresSynastry ? '2 charts' : 'Locked at order'}
            </span>
          </div>

          {isAuthenticated || effectivePreviewMode ? (
            profilesLoading ? (
              <div className="flex items-center gap-2 text-xs text-[#8B8275] py-2">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Loading birth profiles…</span>
              </div>
            ) : profiles.length === 0 ? (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3.5 py-3 text-xs text-[#5C5449]">
                <span>No birth profile yet.</span>
                <Link
                  to="/app/profiles"
                  className="inline-flex min-h-[44px] items-center gap-1.5 px-3 font-semibold text-[#3D3830] underline underline-offset-2"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Add profile
                </Link>
              </div>
            ) : (
              <div className="space-y-2.5">
                {/* Chart A (Primary / Single) */}
                <div className="rounded-xl border border-[#3D3830]/12 bg-[#FDFBF7] p-3 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[10.5px] font-semibold uppercase tracking-[0.04em] text-[#8B8275]">
                        {product.requiresSynastry ? 'Chart A · Your Profile' : 'Selected Chart'}
                      </p>
                      <p className="text-[13.5px] font-semibold text-[#3D3830] truncate mt-0.5">
                        {primaryProfile ? (
                          <>
                            {primaryProfile.name}
                            {primaryProfile.is_default && (
                              <span className="ml-1.5 text-[11px] font-medium text-[#8B8275]">
                                · You
                              </span>
                            )}
                          </>
                        ) : (
                          'Choose a birth profile'
                        )}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditingChartA((prev) => !prev)}
                      className="min-h-[44px] shrink-0 rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 text-xs font-semibold text-[#3D3830] hover:bg-[#EAE3D7] active:bg-[#E2D9C9] transition-colors cursor-pointer"
                    >
                      {editingChartA ? 'Done' : 'Change'}
                    </button>
                  </div>

                  {!editingChartA && primaryProfile ? (
                    <dl className="grid grid-cols-2 gap-x-3 gap-y-2 pt-2 border-t border-[#3D3830]/8 text-xs">
                      <div className="col-span-2">
                        <dt className="text-[10.5px] text-[#8B8275]">Tradition</dt>
                        <dd className="font-medium text-[#3D3830] mt-0.5">{traditionLabel}</dd>
                      </div>
                      <div>
                        <dt className="text-[10.5px] text-[#8B8275]">Date of birth</dt>
                        <dd className="font-medium tabular-nums text-[#3D3830] mt-0.5">
                          {formatBirthDateDisplay(primaryProfile.birth_date)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[10.5px] text-[#8B8275]">Time of birth</dt>
                        <dd className="font-medium tabular-nums text-[#3D3830] mt-0.5">
                          {formatBirthTimeDisplay(primaryProfile.birth_time)}
                        </dd>
                      </div>
                      <div className="col-span-2">
                        <dt className="text-[10.5px] text-[#8B8275]">Place of birth</dt>
                        <dd className="font-medium text-[#3D3830] mt-0.5 break-words">
                          {formatBirthPlaceDisplay(primaryProfile)}
                        </dd>
                      </div>
                    </dl>
                  ) : (
                    <div className="space-y-2.5 pt-2 border-t border-[#3D3830]/8">
                      <div>
                        <label className="block text-[11px] font-medium text-[#5C5449] mb-1">
                          {product.requiresSynastry ? 'Chart A profile' : 'Birth profile'}
                        </label>
                        <CustomSelect
                          value={primaryProfileId}
                          onChange={(val) => {
                            onPrimaryProfileChange(val);
                            setEditingChartA(false);
                          }}
                          options={profileOptions}
                          placeholder="Select birth profile"
                          searchable={profileOptions.length > 5}
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-[#5C5449] mb-1">
                          Tradition
                        </label>
                        <CustomSelect
                          value={astrologyMode}
                          onChange={(val) => {
                            onAstrologyModeChange(val === 'western' ? 'western' : 'vedic');
                          }}
                          options={[
                            { value: 'vedic', label: 'Vedic Astrology · Lahiri' },
                            { value: 'western', label: 'Western Astrology · Tropical' },
                          ]}
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Chart B (Partner Profile for Synastry / Dual-Chart Products) */}
                {product.requiresSynastry && (
                  <div className="rounded-xl border border-[#3D3830]/12 bg-[#FDFBF7] p-3 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[10.5px] font-semibold uppercase tracking-[0.04em] text-[#8B8275]">
                          Chart B · Partner Profile
                        </p>
                        <p className="text-[13.5px] font-semibold text-[#3D3830] truncate mt-0.5">
                          {partnerProfile ? partnerProfile.name : 'Select partner chart'}
                        </p>
                      </div>
                      {partnerProfile && (
                        <button
                          type="button"
                          onClick={() => setEditingChartB((prev) => !prev)}
                          className="min-h-[44px] shrink-0 rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 text-xs font-semibold text-[#3D3830] hover:bg-[#EAE3D7] active:bg-[#E2D9C9] transition-colors cursor-pointer"
                        >
                          {editingChartB ? 'Done' : 'Change'}
                        </button>
                      )}
                    </div>

                    {!editingChartB && partnerProfile ? (
                      <dl className="grid grid-cols-2 gap-x-3 gap-y-2 pt-2 border-t border-[#3D3830]/8 text-xs">
                        <div>
                          <dt className="text-[10.5px] text-[#8B8275]">Date of birth</dt>
                          <dd className="font-medium tabular-nums text-[#3D3830] mt-0.5">
                            {formatBirthDateDisplay(partnerProfile.birth_date)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[10.5px] text-[#8B8275]">Time of birth</dt>
                          <dd className="font-medium tabular-nums text-[#3D3830] mt-0.5">
                            {formatBirthTimeDisplay(partnerProfile.birth_time)}
                          </dd>
                        </div>
                        <div className="col-span-2">
                          <dt className="text-[10.5px] text-[#8B8275]">Place of birth</dt>
                          <dd className="font-medium text-[#3D3830] mt-0.5 break-words">
                            {formatBirthPlaceDisplay(partnerProfile)}
                          </dd>
                        </div>
                      </dl>
                    ) : (
                      <div className="pt-2 border-t border-[#3D3830]/8">
                        <label className="block text-[11px] font-medium text-[#5C5449] mb-1">
                          Partner birth profile
                        </label>
                        <CustomSelect
                          value={partnerProfileId}
                          onChange={(val) => {
                            onPartnerProfileChange(val);
                            if (val) setEditingChartB(false);
                          }}
                          options={[
                            { value: '', label: 'Select partner profile…' },
                            ...profileOptions,
                          ]}
                          placeholder="Choose partner birth profile"
                          searchable={profileOptions.length > 5}
                        />
                      </div>
                    )}

                    {sameSynastryProfile && (
                      <p className="text-xs font-medium text-[#7A3E36]">
                        Choose two different birth profiles for a dual-chart comparison.
                      </p>
                    )}
                  </div>
                )}
              </div>
            )
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="w-full min-h-[44px] rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3.5 text-xs font-semibold text-[#3D3830] hover:bg-[#EAE3D7] transition-colors cursor-pointer"
            >
              Sign in to confirm your birth chart profile
            </button>
          )}
        </div>

        {/* Notices / errors */}
        {previewNotice && (
          <div className="rounded-xl border border-[#2D6A4F]/25 bg-[#2D6A4F]/8 px-3.5 py-2.5 text-xs text-[#1F4B37]">
            {previewNotice}
          </div>
        )}

        {submitError && (
          <div className="rounded-xl border border-[#7A3E36]/25 bg-[#7A3E36]/8 px-3.5 py-2.5 text-xs text-[#7A3E36] space-y-2">
            <div className="flex items-start gap-2">
              <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
              <span>{submitError}</span>
            </div>
            {insufficientCredits && (
              <Link
                to="/app/billing"
                className="inline-flex items-center justify-center rounded-lg bg-[#4A453D] px-3 py-1.5 text-xs font-medium text-[#FAF7F2]"
              >
                Top up credits
              </Link>
            )}
          </div>
        )}
      </div>

      {/* Pinned Tactile Action Footer */}
      <div
        className={`shrink-0 border-t border-[#3D3830]/10 bg-[#EDE7DC] ${
          mode === 'sheet'
            ? 'px-5 pt-3.5 pb-[max(1.1rem,env(safe-area-inset-bottom))]'
            : 'px-5 py-4 rounded-b-[22px]'
        }`}
      >
        <div className="flex items-baseline justify-between gap-2 mb-3">
          <div className="flex items-baseline gap-2 min-w-0">
            <span className="font-mono tabular-nums text-base font-semibold text-[#3D3830]">
              {priceCreditsText}
            </span>
            {currencyEstimateText && (
              <span className="text-xs text-[#8B8275] truncate">{currencyEstimateText}</span>
            )}
          </div>
          {isAuthenticated && !effectivePreviewMode ? (
            <span className="text-[11px] text-[#8B8275] font-mono tabular-nums shrink-0">
              Balance {creditsBalance.toLocaleString()}
            </span>
          ) : (
            <span className="text-[11px] text-[#8B8275] shrink-0">
              {product.estimatedDurationLabel || 'Ready in minutes'}
            </span>
          )}
        </div>

        <button
          type="button"
          disabled={submitting || (isAuthenticated && !effectivePreviewMode && !primaryProfileId && profiles.length > 0)}
          onClick={isAuthenticated || effectivePreviewMode ? onSubmitOrder : onSignIn}
          className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-[14px] px-5 py-3 text-[14.5px] font-semibold text-[#FAF7F2] whitespace-nowrap transition-[transform,box-shadow,filter] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] active:translate-y-[1.5px] disabled:opacity-55 cursor-pointer"
          style={{
            background: 'linear-gradient(180deg, #5A5248 0%, #443E37 52%, #35302A 100%)',
            boxShadow:
              'inset 0 1px 0 rgba(255,250,240,0.22), inset 0 -1.5px 0 rgba(28,24,20,0.45), 0 6px 14px -4px rgba(45,40,34,0.38), 0 2px 4px rgba(45,40,34,0.18)',
          }}
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Starting analysis…</span>
            </>
          ) : (
            <span>{isAuthenticated || effectivePreviewMode ? 'Request Analysis' : 'Sign in to Request'}</span>
          )}
        </button>
      </div>
    </div>
  );

  if (mode === 'inspector') {
    return (
      <aside className="hidden lg:flex flex-col rounded-[22px] border border-[#3D3830]/14 bg-[#FDFBF7] overflow-hidden min-h-[420px] max-h-[calc(100dvh-140px)] sticky top-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_12px_30px_-14px_rgba(61,56,48,0.18),0_2px_6px_rgba(61,56,48,0.06)]">
        {bodyContent}
      </aside>
    );
  }

  // Mobile Bottom Sheet
  return (
    <div
      className="fixed inset-0 z-50 lg:hidden flex flex-col justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
    >
      <div
        className="absolute inset-0 bg-[#25221E]/40 backdrop-blur-[2px] transition-opacity duration-200"
        onClick={onClose}
      />
      <div
        className={`relative w-full bg-[#FDFBF7] rounded-t-[26px] border-t border-[#FAF7F2]/80 flex flex-col transition-[max-height] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] shadow-[0_-14px_40px_-12px_rgba(37,34,30,0.36)] ${
          expanded ? 'max-h-[94dvh]' : 'max-h-[84dvh]'
        }`}
      >
        {/* Drag / Expand Handle */}
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-label={expanded ? 'Collapse details' : 'Expand details'}
          className="w-full py-2.5 flex items-center justify-center shrink-0 cursor-pointer"
        >
          <span className="h-1 w-10 rounded-full bg-[#3D3830]/20" />
        </button>
        {bodyContent}
      </div>
    </div>
  );
};

export default PackageDetailSheet;
