import React, { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Pencil,
  Trash2,
  Users,
} from 'lucide-react';
import CustomSelect from '../app/CustomSelect';
import TopicDropdown from './TopicDropdown';
import PackageDropdown from './PackageDropdown';
import {
  formatBirthDateDisplay,
  formatBirthPlaceDisplay,
  formatBirthTimeDisplay,
} from './PackageDetailSheet';
import AuthorAttributionChip from './AuthorAttributionChip';
import type { ConsultationAuthorSummary } from '../../lib/instantClaritySchema';
import type { PackageDraftSlot } from './consultationDraftStorage';
import type {
  InstantClarityProductDTO,
  InstantClarityTopicDTO,
  SimpleProfileOption,
} from './types';
import { formatFixedUsd } from '../../lib/currency';

function formatProfileLabel(p: SimpleProfileOption): string {
  const short = p.short_name?.trim();
  if (p.is_default) {
    return short ? `You (${short})` : `You — ${p.name}`;
  }
  return short && short.toLowerCase() !== p.name.toLowerCase() ? `${short} — ${p.name}` : p.name;
}

export interface InlinePackageCardProps {
  slot: PackageDraftSlot;
  index: number;
  totalSlots: number;
  topics: InstantClarityTopicDTO[];
  products: InstantClarityProductDTO[];
  product: InstantClarityProductDTO | null;
  profiles: SimpleProfileOption[];
  primaryProfileId: string;
  isAuthenticated: boolean;
  effectivePreviewMode: boolean;
  canRemove: boolean;
  onUpdateSlot: (localId: string, patch: Partial<PackageDraftSlot>) => void;
  onSelectProduct: (localId: string, product: InstantClarityProductDTO) => void;
  onRemoveSlot: (localId: string) => void;
  onOpenAuthorProfile?: (author: ConsultationAuthorSummary) => void;
}

const CONTEXT_HELPER_TEXT =
  'Feel free to provide as much context and detail as you’d like. The more context you provide, the more accurate and relevant the analysis is likely to be.';

const InlinePackageCard: React.FC<InlinePackageCardProps> = ({
  slot,
  index,
  totalSlots,
  topics,
  products,
  product,
  profiles,
  primaryProfileId,
  isAuthenticated,
  effectivePreviewMode,
  canRemove,
  onUpdateSlot,
  onSelectProduct,
  onRemoveSlot,
  onOpenAuthorProfile,
}) => {
  const [methodologyOpen, setMethodologyOpen] = useState(false);
  const [editingPartner, setEditingPartner] = useState(false);
  const [descriptionOverflowing, setDescriptionOverflowing] = useState(false);
  const [scrolledToBottom, setScrolledToBottom] = useState(false);
  const descriptionScrollRef = useRef<HTMLDivElement | null>(null);

  const detailsFullyExpanded = slot.detailsExpanded === true;

  // Reset scroll position and re-measure overflow whenever the selected package changes
  useEffect(() => {
    const el = descriptionScrollRef.current;
    if (!el) {
      setDescriptionOverflowing(false);
      setScrolledToBottom(false);
      return;
    }
    el.scrollTop = 0;
    setScrolledToBottom(false);
    const checkOverflow = () => {
      if (!descriptionScrollRef.current) return;
      const { scrollHeight, clientHeight } = descriptionScrollRef.current;
      setDescriptionOverflowing(scrollHeight > clientHeight + 6);
    };
    const raf = window.requestAnimationFrame(checkOverflow);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(checkOverflow) : null;
    if (ro) ro.observe(el);
    return () => {
      window.cancelAnimationFrame(raf);
      ro?.disconnect();
    };
  }, [product?.slug, detailsFullyExpanded]);

  const handleDescriptionScroll = () => {
    const el = descriptionScrollRef.current;
    if (!el) return;
    setScrolledToBottom(el.scrollTop + el.clientHeight >= el.scrollHeight - 12);
  };

  const profileOptions = profiles.map((p) => ({
    value: p.id,
    label: formatProfileLabel(p),
  }));

  const partnerProfile = slot.partnerProfileId
    ? profiles.find((p) => p.id === slot.partnerProfileId) || null
    : null;
  const sameSynastryProfile =
    Boolean(product?.requiresSynastry) &&
    Boolean(slot.partnerProfileId) &&
    slot.partnerProfileId === primaryProfileId;

  const livePrice = product ? product.priceCredits : slot.priceCredits;
  const deliverables = product && Array.isArray(product.deliverables) ? product.deliverables : [];
  const hasIntake =
    Boolean(product) && Array.isArray(product?.intakeSchema) && product.intakeSchema.length > 0;
  const canRevealMethodology = Boolean(
    product?.methodologyMarkdown?.trim() || product?.importantNoteMarkdown?.trim()
  );

  const filledIntakeCount = Object.values(slot.intakeAnswers || {}).filter(
    (v) => v !== undefined && v !== null && String(v).trim() !== ''
  ).length;

  // Compact collapsed summary when user finishes reviewing/configuring a selected package
  if (product && slot.collapsed) {
    return (
      <article className="rounded-[18px] border border-[rgba(61,56,48,0.12)] bg-[#F5F1E9] p-4 transition-colors">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-bold uppercase tracking-[0.05em] text-[#6E665B]">
                Consultation {index + 1}
              </span>
              {product.requiresSynastry && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5C5449]">
                  <Users className="h-3 w-3" aria-hidden="true" />
                  <span>Dual chart</span>
                </span>
              )}
            </div>
            <h3 className="font-cc-display text-[17px] font-bold text-[#3D3830] leading-snug break-words">
              {product.name}
            </h3>
            {product.author && onOpenAuthorProfile && (
              <div className="pt-0.5">
                <AuthorAttributionChip
                  author={product.author}
                  onSelect={onOpenAuthorProfile}
                  variant="inline"
                />
              </div>
            )}

            {(partnerProfile || filledIntakeCount > 0 || slot.userContext.trim()) && (
              <div className="text-xs text-[#5C5449] space-y-1 pt-0.5">
                {product.requiresSynastry && (
                  <p className={sameSynastryProfile || !partnerProfile ? 'text-[#7A3E36] font-semibold' : ''}>
                    {partnerProfile
                      ? `Partner: ${partnerProfile.name}`
                      : 'Partner birth chart required'}
                  </p>
                )}
                {filledIntakeCount > 0 && (
                  <p className="text-[#6E665B]">
                    {filledIntakeCount} intake detail{filledIntakeCount === 1 ? '' : 's'} provided
                  </p>
                )}
                {slot.userContext.trim() && (
                  <p className="line-clamp-2 text-[#5C5449] leading-relaxed">
                    “{slot.userContext.trim()}”
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-[rgba(61,56,48,0.10)]">
            <span className="font-mono tabular-nums text-[14px] font-bold text-[#3D3830]">
              {formatFixedUsd(livePrice)}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onUpdateSlot(slot.localId, { collapsed: false })}
                className="min-h-[38px] px-3 rounded-[10px] border border-[rgba(61,56,48,0.16)] bg-[#FFFFFF] hover:bg-[#FAF7F2] inline-flex items-center gap-1.5 text-xs font-semibold text-[#3D3830] cc-focus-ring cursor-pointer"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Edit</span>
              </button>
              {canRemove && (
                <button
                  type="button"
                  onClick={() => onRemoveSlot(slot.localId)}
                  aria-label={`Remove ${product.name}`}
                  className="min-h-[38px] w-9 rounded-[10px] hover:bg-[#7A3E36]/10 inline-flex items-center justify-center text-[#6E665B] hover:text-[#7A3E36] cc-focus-ring cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="space-y-4 min-w-0">
      {/* Region 1: Choose your consultation (tinted Warm Stone surface) */}
      <div className="rounded-[18px] border border-[rgba(61,56,48,0.10)] bg-[#F5F1E9] p-4 sm:p-5 space-y-3.5">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-[13px] font-bold uppercase tracking-[0.06em] text-[#3D3830]">
              {totalSlots > 1 ? `Consultation ${index + 1}` : 'Choose your consultation'}
            </h2>
            {totalSlots === 1 && !product && (
              <p className="text-xs text-[#6E665B] mt-0.5">
                Pick a life area or search all available consultations.
              </p>
            )}
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {product && totalSlots > 1 && (
              <button
                type="button"
                onClick={() => onUpdateSlot(slot.localId, { collapsed: true })}
                className="min-h-[34px] px-2.5 rounded-lg text-xs font-semibold text-[#5C5449] hover:text-[#3D3830] hover:bg-[#FFFFFF]/70 inline-flex items-center gap-1 cc-focus-ring cursor-pointer"
              >
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Collapse</span>
              </button>
            )}
            {canRemove && (
              <button
                type="button"
                onClick={() => onRemoveSlot(slot.localId)}
                aria-label="Remove this consultation"
                className="min-h-[34px] px-2.5 rounded-lg text-xs font-semibold text-[#6E665B] hover:text-[#7A3E36] hover:bg-[#7A3E36]/8 inline-flex items-center gap-1 cc-focus-ring cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Remove</span>
              </button>
            )}
          </div>
        </div>

        <div className="space-y-2.5">
          <TopicDropdown
            topics={topics}
            value={slot.topicSlug}
            onChange={(nextTopicSlug) => {
              onUpdateSlot(slot.localId, { topicSlug: nextTopicSlug });
            }}
          />
          <PackageDropdown
            products={products}
            topics={topics}
            activeTopicSlug={slot.topicSlug}
            value={slot.productSlug}
            onChange={(selected) => onSelectProduct(slot.localId, selected)}
          />
        </div>
      </div>

      {product && (
        <div className="space-y-4">
          {/* Region 2: Selected package with bounded non-trapping scroll container */}
          <div className="rounded-[18px] border border-[rgba(61,56,48,0.10)] bg-[#FAF7F2] p-4 sm:p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 pb-2.5 border-b border-[rgba(61,56,48,0.08)]">
              <div className="min-w-0 space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#8B7355]">
                  Selected package
                </p>
                <h3 className="font-cc-display text-lg sm:text-[21px] font-bold leading-tight tracking-[-0.02em] text-[#3D3830] [text-wrap:balance]">
                  {product.name}
                </h3>
                {product.author && onOpenAuthorProfile && (
                  <div className="pt-0.5">
                    <AuthorAttributionChip
                      author={product.author}
                      onSelect={onOpenAuthorProfile}
                      variant="inline"
                    />
                  </div>
                )}
              </div>
              <span className="font-mono tabular-nums text-[15px] font-bold text-[#3D3830] shrink-0">
                {formatFixedUsd(product.priceCredits)}
              </span>
            </div>

            {product.requiresSynastry && (
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5C5449]">
                <Users className="h-3.5 w-3.5 text-[#8B7355]" aria-hidden="true" />
                <span>Dual-chart analysis — requires both your chart and a partner chart</span>
              </p>
            )}

            {/* Bounded scrollable package details — overscroll-auto prevents mobile scroll-trapping */}
            <div className="relative">
              <div
                ref={descriptionScrollRef}
                onScroll={handleDescriptionScroll}
                data-testid="package-description-scroll"
                className={`space-y-4 transition-[max-height] duration-200 ease-out pr-1 ${
                  detailsFullyExpanded
                    ? 'max-h-none overflow-visible'
                    : 'max-h-[250px] sm:max-h-[280px] overflow-y-auto overscroll-auto'
                }`}
              >
                <p className="text-[14.5px] font-semibold leading-relaxed text-[#3D3830]">
                  {product.shortDescription || product.customerQuestion}
                </p>

                {product.aboutMarkdown?.trim() && (
                  <div className="space-y-2.5 text-[14px] leading-[1.65] text-[#5C5449] [&_strong]:font-semibold [&_strong]:text-[#3D3830]">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {product.aboutMarkdown}
                    </ReactMarkdown>
                  </div>
                )}

                {deliverables.length > 0 && (
                  <div className="rounded-[14px] border border-[rgba(61,56,48,0.10)] bg-[#FFFFFF] p-4 space-y-2.5">
                    <p className="text-[11px] font-bold uppercase tracking-[0.05em] text-[#6E665B]">
                      What you will discover
                    </p>
                    <ul className="space-y-2.5">
                      {deliverables.map((item, idx) => (
                        <li
                          key={item.id || `${product.slug}-del-${idx}`}
                          className="flex items-start gap-2.5 text-[13.5px] leading-relaxed text-[#5C5449]"
                        >
                          <Check
                            className="h-4 w-4 text-[#2D6A4F] shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <span className="font-semibold text-[#3D3830]">{item.title}</span>
                            {item.description ? (
                              <p className="text-[12.5px] text-[#6E665B] mt-0.5 leading-relaxed">
                                {item.description}
                              </p>
                            ) : null}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {canRevealMethodology && (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => setMethodologyOpen((prev) => !prev)}
                      className="inline-flex items-center gap-1.5 min-h-[36px] text-xs font-semibold text-[#6B5733] hover:text-[#3D3830] transition-colors cursor-pointer cc-focus-ring rounded-lg"
                    >
                      <span>
                        {methodologyOpen ? 'Hide how we investigate' : 'How we investigate'}
                      </span>
                      {methodologyOpen ? (
                        <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </button>

                    {methodologyOpen && (
                      <div className="space-y-2.5 rounded-[14px] bg-[#F1ECE3] border border-[rgba(61,56,48,0.10)] p-3.5 text-[13px] leading-relaxed text-[#5C5449]">
                        {product.methodologyMarkdown?.trim() && (
                          <div className="space-y-2 [&_strong]:font-semibold [&_strong]:text-[#3D3830]">
                            <ReactMarkdown remarkPlugins={[remarkGfm]}>
                              {product.methodologyMarkdown}
                            </ReactMarkdown>
                          </div>
                        )}
                        {product.importantNoteMarkdown?.trim() && (
                          <div className="rounded-xl border border-[#B8965A]/35 bg-[#FBF6EB] px-3 py-2 text-xs text-[#5E4A24]">
                            <strong className="font-semibold text-[#3D3830]">Important: </strong>
                            {product.importantNoteMarkdown}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Subtle bottom fade gradient when collapsed and content overflows */}
              {!detailsFullyExpanded && descriptionOverflowing && !scrolledToBottom && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[#FAF7F2] via-[#FAF7F2]/85 to-transparent"
                />
              )}
            </div>

            {(descriptionOverflowing || detailsFullyExpanded) && (
              <div className="pt-1 flex items-center justify-between gap-2 border-t border-[rgba(61,56,48,0.08)]">
                <button
                  type="button"
                  aria-expanded={detailsFullyExpanded}
                  onClick={() =>
                    onUpdateSlot(slot.localId, { detailsExpanded: !detailsFullyExpanded })
                  }
                  className="min-h-[38px] inline-flex items-center gap-1.5 text-xs font-bold text-[#3D3830] hover:text-[#6B5733] transition-colors cursor-pointer cc-focus-ring rounded-lg px-1 -ml-1"
                >
                  <span>
                    {detailsFullyExpanded ? 'Show compact summary' : 'Expand package details'}
                  </span>
                  {detailsFullyExpanded ? (
                    <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
              </div>
            )}
          </div>

          {/* Inline Partner Chart selection when dual-chart is required */}
          {product.requiresSynastry && (isAuthenticated || effectivePreviewMode) && (
            <div className="rounded-[18px] border border-[rgba(61,56,48,0.10)] bg-[#F5F1E9] p-4 sm:p-5 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#6E665B]">
                    Partner birth chart
                  </p>
                  <p className="text-[14.5px] font-bold text-[#3D3830] truncate mt-0.5">
                    {partnerProfile ? partnerProfile.name : 'Select partner chart'}
                  </p>
                </div>
                {partnerProfile && (
                  <button
                    type="button"
                    onClick={() => setEditingPartner((prev) => !prev)}
                    className="min-h-[38px] shrink-0 rounded-[10px] border border-[rgba(61,56,48,0.18)] bg-[#FFFFFF] px-3 text-xs font-semibold text-[#3D3830] hover:bg-[#FDFBF7] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(61,56,48,0.04)] cursor-pointer cc-focus-ring"
                  >
                    {editingPartner ? 'Done' : 'Change'}
                  </button>
                )}
              </div>

              {!editingPartner && partnerProfile ? (
                <p className="text-xs text-[#5C5449] leading-relaxed">
                  <span className="tabular-nums">
                    {formatBirthDateDisplay(partnerProfile.birth_date)}
                  </span>
                  {' · '}
                  <span className="tabular-nums">
                    {formatBirthTimeDisplay(partnerProfile.birth_time)}
                  </span>
                  {' · '}
                  {formatBirthPlaceDisplay(partnerProfile)}
                </p>
              ) : (
                <CustomSelect
                  value={slot.partnerProfileId}
                  onChange={(val) => {
                    onUpdateSlot(slot.localId, { partnerProfileId: val });
                    if (val) setEditingPartner(false);
                  }}
                  options={[
                    { value: '', label: 'Select partner profile…' },
                    ...profileOptions,
                  ]}
                  placeholder="Choose partner birth profile"
                  searchable={profileOptions.length > 5}
                  boldTrigger
                  surface="elevated"
                  triggerClassName="border-[rgba(61,56,48,0.18)]"
                />
              )}

              {sameSynastryProfile && (
                <p className="text-xs font-semibold text-[#7A3E36]">
                  Please select a different person than your primary birth profile.
                </p>
              )}
            </div>
          )}

          {/* Region 3: Additional context (product-specific intake + personal context textarea) */}
          <div className="rounded-[18px] border border-[rgba(61,56,48,0.10)] bg-[#F5F1E9] p-4 sm:p-5 space-y-4">
            <div className="space-y-0.5">
              <p className="text-[13px] font-bold uppercase tracking-[0.06em] text-[#3D3830]">
                Additional context
              </p>
              <p className="text-[12.5px] leading-relaxed text-[#5C5449]">{CONTEXT_HELPER_TEXT}</p>
            </div>

            {hasIntake && (isAuthenticated || effectivePreviewMode) && (
              <div className="space-y-3.5 pb-3 border-b border-[rgba(61,56,48,0.10)]">
                {product.intakeSchema.map((field) => {
                  const val = slot.intakeAnswers[field.id];
                  return (
                    <div key={field.id} className="space-y-1.5">
                      <label className="block text-[13px] font-bold text-[#3D3830]">
                        {field.label}
                        {field.required && <span className="text-[#7A3E36] ml-1">*</span>}
                      </label>
                      {field.type === 'select' ? (
                        <CustomSelect
                          value={typeof val === 'string' ? val : ''}
                          onChange={(nextVal) =>
                            onUpdateSlot(slot.localId, {
                              intakeAnswers: { ...slot.intakeAnswers, [field.id]: nextVal },
                            })
                          }
                          options={[
                            { value: '', label: field.placeholder || 'Select an option…' },
                            ...(field.options || []).map((opt) => ({ value: opt, label: opt })),
                          ]}
                          boldTrigger
                          surface="elevated"
                          triggerClassName="border-[rgba(61,56,48,0.18)]"
                        />
                      ) : field.type === 'textarea' ? (
                        <textarea
                          rows={3}
                          value={typeof val === 'string' ? val : ''}
                          onChange={(e) =>
                            onUpdateSlot(slot.localId, {
                              intakeAnswers: { ...slot.intakeAnswers, [field.id]: e.target.value },
                            })
                          }
                          placeholder={field.placeholder || ''}
                          className="w-full rounded-[12px] border border-[rgba(61,56,48,0.18)] bg-[#FFFFFF] px-3.5 py-2.5 text-[14px] leading-relaxed text-[#3D3830] placeholder:text-[#6E665B]/75 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(61,56,48,0.04)] hover:border-[rgba(61,56,48,0.28)] focus:outline-none focus:border-[#8B7355] focus:ring-2 focus:ring-[#B8965A]/25"
                        />
                      ) : field.type === 'boolean' ? (
                        <label className="inline-flex items-center gap-2 text-[13px] font-medium text-[#3D3830] cursor-pointer py-1">
                          <input
                            type="checkbox"
                            checked={val === true}
                            onChange={(e) =>
                              onUpdateSlot(slot.localId, {
                                intakeAnswers: { ...slot.intakeAnswers, [field.id]: e.target.checked },
                              })
                            }
                            className="accent-[#4A453D] h-4 w-4"
                          />
                          <span>{field.placeholder || 'Yes'}</span>
                        </label>
                      ) : field.type === 'number' ? (
                        <input
                          type="number"
                          value={typeof val === 'number' || typeof val === 'string' ? val : ''}
                          onChange={(e) =>
                            onUpdateSlot(slot.localId, {
                              intakeAnswers: { ...slot.intakeAnswers, [field.id]: e.target.value },
                            })
                          }
                          placeholder={field.placeholder || ''}
                          className="w-full min-h-[46px] rounded-[12px] border border-[rgba(61,56,48,0.18)] bg-[#FFFFFF] px-3.5 py-2.5 text-[14px] font-mono tabular-nums text-[#3D3830] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(61,56,48,0.04)] hover:border-[rgba(61,56,48,0.28)] focus:outline-none focus:border-[#8B7355] focus:ring-2 focus:ring-[#B8965A]/25"
                        />
                      ) : (
                        <input
                          type="text"
                          value={typeof val === 'string' ? val : ''}
                          onChange={(e) =>
                            onUpdateSlot(slot.localId, {
                              intakeAnswers: { ...slot.intakeAnswers, [field.id]: e.target.value },
                            })
                          }
                          placeholder={field.placeholder || ''}
                          className="w-full min-h-[46px] rounded-[12px] border border-[rgba(61,56,48,0.18)] bg-[#FFFFFF] px-3.5 py-2.5 text-[14px] text-[#3D3830] placeholder:text-[#6E665B]/75 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(61,56,48,0.04)] hover:border-[rgba(61,56,48,0.28)] focus:outline-none focus:border-[#8B7355] focus:ring-2 focus:ring-[#B8965A]/25"
                        />
                      )}
                      {field.help_text && (
                        <p className="text-[11.5px] text-[#6E665B]">{field.help_text}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor={`pkg-context-${slot.localId}`}
                className="block text-[13px] font-bold text-[#3D3830]"
              >
                Your questions &amp; context
                <span className="font-normal text-[#6E665B]"> · optional</span>
              </label>
              <textarea
                id={`pkg-context-${slot.localId}`}
                rows={5}
                value={slot.userContext}
                onChange={(e) => onUpdateSlot(slot.localId, { userContext: e.target.value })}
                placeholder="Share your situation, timeline, specific decisions, or anything you want examined closely…"
                className="w-full min-h-[140px] rounded-[12px] border border-[rgba(61,56,48,0.18)] bg-[#FFFFFF] px-4 py-3.5 text-[15px] leading-[1.6] text-[#3D3830] placeholder:text-[#6E665B]/75 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(61,56,48,0.04)] hover:border-[rgba(61,56,48,0.28)] focus:outline-none focus:border-[#8B7355] focus:ring-2 focus:ring-[#B8965A]/25 transition-colors resize-y"
              />
            </div>
          </div>
        </div>
      )}
    </article>
  );
};

export default InlinePackageCard;
