import React, { useState } from 'react';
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
}) => {
  const [methodologyOpen, setMethodologyOpen] = useState(false);
  const [editingPartner, setEditingPartner] = useState(false);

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
      <article className="rounded-[20px] border border-[#3D3830]/14 bg-[#FDFBF7] p-4 transition-colors">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#8B8275]">
                Consultation {index + 1}
              </span>
              {product.requiresSynastry && (
                <span className="inline-flex items-center gap-1 text-[11px] text-[#6E6559]">
                  <Users className="h-3 w-3" aria-hidden="true" />
                  <span>Dual chart</span>
                </span>
              )}
            </div>
            <h3 className="font-cc-display text-[17px] font-semibold text-[#3D3830] leading-snug break-words">
              {product.name}
            </h3>

            {(partnerProfile || filledIntakeCount > 0 || slot.userContext.trim()) && (
              <div className="text-xs text-[#5C5449] space-y-1 pt-0.5">
                {product.requiresSynastry && (
                  <p className={sameSynastryProfile || !partnerProfile ? 'text-[#7A3E36] font-medium' : ''}>
                    {partnerProfile
                      ? `Partner: ${partnerProfile.name}`
                      : 'Partner birth chart required'}
                  </p>
                )}
                {filledIntakeCount > 0 && (
                  <p className="text-[#8B8275]">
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

          <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#3D3830]/8">
            <span className="font-mono tabular-nums text-[13.5px] font-semibold text-[#3D3830]">
              {formatFixedUsd(livePrice)}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onUpdateSlot(slot.localId, { collapsed: false })}
                className="min-h-[38px] px-3 rounded-xl border border-[#3D3830]/14 bg-[#FAF7F2] hover:bg-[#EAE3D7] inline-flex items-center gap-1.5 text-xs font-semibold text-[#3D3830] cursor-pointer"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Edit</span>
              </button>
              {canRemove && (
                <button
                  type="button"
                  onClick={() => onRemoveSlot(slot.localId)}
                  aria-label={`Remove ${product.name}`}
                  className="min-h-[38px] w-9 rounded-xl hover:bg-[#7A3E36]/10 inline-flex items-center justify-center text-[#8B8275] hover:text-[#7A3E36] cursor-pointer"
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
    <article className="rounded-[22px] border border-[#3D3830]/14 bg-[#FDFBF7] p-4 sm:p-5 space-y-5">
      {/* Slot header (shown neatly when multiple consultations exist or when removing is allowed) */}
      {(totalSlots > 1 || canRemove || product) && (
        <div className="flex items-center justify-between gap-3">
          <span className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#8B8275]">
            {totalSlots > 1 ? `Consultation ${index + 1}` : 'Select a consultation'}
          </span>
          <div className="flex items-center gap-1.5">
            {product && (
              <button
                type="button"
                onClick={() => onUpdateSlot(slot.localId, { collapsed: true })}
                className="min-h-[34px] px-2.5 rounded-lg text-xs font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#3D3830]/6 inline-flex items-center gap-1 cursor-pointer"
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
                className="min-h-[34px] px-2.5 rounded-lg text-xs font-medium text-[#8B8275] hover:text-[#7A3E36] hover:bg-[#7A3E36]/8 inline-flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Remove</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Clean stacked Topic + Package dropdowns */}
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
          activeTopicSlug={slot.topicSlug}
          value={slot.productSlug}
          onChange={(selected) => onSelectProduct(slot.localId, selected)}
        />
      </div>

      {/* Complete inline editorial sales proposition & context editor once selected */}
      {product && (
        <div className="space-y-5 pt-2 border-t border-[#3D3830]/10">
          {/* Header & price */}
          <div className="space-y-2">
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
              <h3 className="font-cc-display text-xl sm:text-[23px] font-semibold leading-tight tracking-[-0.02em] text-[#3D3830] [text-wrap:balance]">
                {product.name}
              </h3>
              <span className="font-mono tabular-nums text-[14px] font-semibold text-[#3D3830] shrink-0">
                {formatFixedUsd(product.priceCredits)}
              </span>
            </div>
            {product.requiresSynastry && (
              <p className="inline-flex items-center gap-1.5 text-xs text-[#6E6559]">
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Dual-chart analysis — requires both your chart and a partner chart</span>
              </p>
            )}
          </div>

          {/* Collapsible editorial sales proposition with generous reading space */}
          <div className="space-y-4">
            <p className="text-[15px] font-medium leading-relaxed text-[#3D3830]">
              {product.shortDescription || product.customerQuestion}
            </p>

            {slot.detailsExpanded && (
              <>
                {product.aboutMarkdown?.trim() && (
                  <div className="space-y-2.5 text-[14px] leading-[1.65] text-[#5C5449] [&_strong]:font-semibold [&_strong]:text-[#3D3830]">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {product.aboutMarkdown}
                    </ReactMarkdown>
                  </div>
                )}

                {deliverables.length > 0 && (
                  <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-4 sm:p-5 space-y-3">
                    <p className="text-xs font-semibold uppercase tracking-[0.04em] text-[#6E6559]">
                      What you will discover
                    </p>
                    <ul className="space-y-3">
                      {deliverables.map((item, idx) => (
                        <li
                          key={item.id || `${product.slug}-del-${idx}`}
                          className="flex items-start gap-2.5 text-[14px] leading-relaxed text-[#5C5449]"
                        >
                          <Check
                            className="h-4 w-4 text-[#2D6A4F] shrink-0 mt-1"
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <span className="font-semibold text-[#3D3830]">{item.title}</span>
                            {item.description ? (
                              <p className="text-[13px] text-[#6B6256] mt-0.5 leading-relaxed">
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
                  <div className="space-y-2.5">
                    <button
                      type="button"
                      onClick={() => setMethodologyOpen((prev) => !prev)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B5733] hover:text-[#3D3830] transition-colors cursor-pointer py-1"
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
                      <div className="space-y-3 rounded-2xl bg-[#F4EFE6]/75 border border-[#3D3830]/10 p-4 text-[13px] leading-relaxed text-[#5C5449]">
                        {product.methodologyMarkdown?.trim() && (
                          <div className="space-y-2 [&_strong]:font-semibold [&_strong]:text-[#3D3830]">
                            <ReactMarkdown remarkPlugins={[remarkGfm]}>
                              {product.methodologyMarkdown}
                            </ReactMarkdown>
                          </div>
                        )}
                        {product.importantNoteMarkdown?.trim() && (
                          <div className="rounded-xl border border-[#B8965A]/30 bg-[#FBF6EB] px-3.5 py-2.5 text-xs text-[#5E4A24]">
                            <strong className="font-semibold text-[#3D3830]">Important: </strong>
                            {product.importantNoteMarkdown}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}

            <button
              type="button"
              onClick={() =>
                onUpdateSlot(slot.localId, { detailsExpanded: !slot.detailsExpanded })
              }
              className="inline-flex items-center gap-1 text-xs font-medium text-[#6E6559] hover:text-[#3D3830] transition-colors cursor-pointer"
            >
              <span>{slot.detailsExpanded ? 'Hide overview & deliverables' : 'Show overview & deliverables'}</span>
              {slot.detailsExpanded ? (
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          </div>

          {/* Inline Partner Chart selection when dual-chart is required */}
          {product.requiresSynastry && (isAuthenticated || effectivePreviewMode) && (
            <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#8B8275]">
                    Partner birth chart
                  </p>
                  <p className="text-[14px] font-semibold text-[#3D3830] truncate mt-0.5">
                    {partnerProfile ? partnerProfile.name : 'Select partner chart'}
                  </p>
                </div>
                {partnerProfile && (
                  <button
                    type="button"
                    onClick={() => setEditingPartner((prev) => !prev)}
                    className="min-h-[38px] shrink-0 rounded-xl border border-[#3D3830]/14 bg-[#FDFBF7] px-3 text-xs font-semibold text-[#3D3830] hover:bg-[#EAE3D7] cursor-pointer"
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
                />
              )}

              {sameSynastryProfile && (
                <p className="text-xs font-medium text-[#7A3E36]">
                  Please select a different person than your primary birth profile.
                </p>
              )}
            </div>
          )}

          {/* Product-specific intake fields */}
          {hasIntake && (isAuthenticated || effectivePreviewMode) && (
            <div className="space-y-3.5 pt-4 border-t border-[#3D3830]/10">
              <p className="text-xs font-semibold uppercase tracking-[0.04em] text-[#6E6559]">
                Specific details for this consultation
              </p>
              {product.intakeSchema.map((field) => {
                const val = slot.intakeAnswers[field.id];
                return (
                  <div key={field.id} className="space-y-1.5">
                    <label className="block text-[13px] font-medium text-[#3D3830]">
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
                        className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2.5 text-[14px] leading-relaxed text-[#3D3830] placeholder:text-[#8B8275] focus:outline-none focus:border-[#4A453D]/45 focus:bg-[#FDFBF7]"
                      />
                    ) : field.type === 'boolean' ? (
                      <label className="inline-flex items-center gap-2 text-[13px] text-[#5C5449] cursor-pointer py-1">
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
                        className="w-full min-h-[46px] rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2.5 text-[14px] font-mono tabular-nums text-[#3D3830] focus:outline-none focus:border-[#4A453D]/45 focus:bg-[#FDFBF7]"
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
                        className="w-full min-h-[46px] rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2.5 text-[14px] text-[#3D3830] placeholder:text-[#8B8275] focus:outline-none focus:border-[#4A453D]/45 focus:bg-[#FDFBF7]"
                      />
                    )}
                    {field.help_text && (
                      <p className="text-[11.5px] text-[#8B8275]">{field.help_text}</p>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Comfortable inline long-form personal context editor (never inside a modal/sheet) */}
          <div className="space-y-2 pt-4 border-t border-[#3D3830]/10">
            <label
              htmlFor={`pkg-context-${slot.localId}`}
              className="block text-[13.5px] font-semibold text-[#3D3830]"
            >
              Your questions &amp; context
              <span className="font-normal text-[#8B8275]"> · optional</span>
            </label>
            <p className="text-[12.5px] leading-relaxed text-[#6E6559]">{CONTEXT_HELPER_TEXT}</p>
            <textarea
              id={`pkg-context-${slot.localId}`}
              rows={5}
              value={slot.userContext}
              onChange={(e) => onUpdateSlot(slot.localId, { userContext: e.target.value })}
              placeholder="Share your situation, timeline, specific decisions, or anything you want examined closely…"
              className="w-full min-h-[140px] rounded-[16px] border border-[#3D3830]/16 bg-[#FAF7F2] px-4 py-3.5 text-[15px] leading-[1.6] text-[#3D3830] placeholder:text-[#8B8275] shadow-[inset_0_1.5px_3px_rgba(61,56,48,0.06)] focus:outline-none focus:border-[#4A453D]/45 focus:bg-[#FDFBF7] transition-colors resize-y"
            />
          </div>
        </div>
      )}
    </article>
  );
};

export default InlinePackageCard;
