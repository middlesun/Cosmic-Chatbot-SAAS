import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronDown,
  ChevronUp,
  MessageSquare,
  PlayCircle,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import WhatItMeansBlock, {
  getObservatoryActionButtonClass,
  getObservatoryActionIconClass,
  type WhatItMeansContextValue,
  type WhatItMeansRowConfig,
} from '../WhatItMeansBlock';
import {
  formatWhatItMeansCostLabel,
  makeSubjectLookupKey,
} from '../../../lib/subjectInterpretationKey';

export type StatusTone = 'olive' | 'sand' | 'clay' | 'neutral';

export type SurfaceTone = 'parchment' | 'sage' | 'terracotta' | 'caramel';

export interface InsightsComparisonColumn {
  key: string;
  label: string;
  align?: 'left' | 'right' | 'center';
  className?: string;
}

export interface InsightsComparisonRow {
  id: string;
  primary: string;
  primarySubtext?: string;
  accentColor?: string;
  mobileKeyFact: string;
  cells: Record<string, React.ReactNode>;
  statusText?: string;
  statusTone?: StatusTone;
  scoreText?: string;
  insightSummary?: string;
  practicalGuidance?: string;
  verificationLabel?: 'Verified' | 'AI Investigated' | 'AI Synthesis';
  astrologicalDetails?: string[];
  suggestedQuestions?: Array<{ label: string; url: string }>;
  exploreVideosUrl?: string;
  askCouncilUrl?: string;
  whatItMeans?: WhatItMeansRowConfig | null;
}

export interface InsightsComparisonTableProps {
  columns: InsightsComparisonColumn[];
  rows: InsightsComparisonRow[];
  surfaceTone?: SurfaceTone;
  emptyMessage?: string;
  primaryHeader?: string;
  primaryColClassName?: string;
  statusHeader?: string;
  nowrapHeaders?: boolean;
  defaultExpandedIds?: string[];
  highlightedRowId?: string | null;
  interpretationContext?: WhatItMeansContextValue;
}

function stripRawFactPrefix(line: string): string {
  return line
    .replace(/\bfact:[a-z0-9_.:-]+\b/gi, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/^[\s:;·-]+/, '')
    .trim();
}

const STATUS_TONE_CLASSES: Record<StatusTone, string> = {
  olive: 'bg-[#E8EFE3] text-[#35674C] border border-[#35674C]/25',
  sand: 'bg-[#F5EBD6] text-[#7A5D28] border border-[#C0A36C]/40',
  clay: 'bg-[#F2E5DE] text-[#A45E50] border border-[#A45E50]/28',
  neutral: 'bg-[#F1ECE3] text-[#5C5449] border border-[#3D3830]/15',
};

const SURFACE_CLASSES: Record<
  SurfaceTone,
  { wrapper: string; thead: string; divider: string; rowHover: string; drawer: string }
> = {
  parchment: {
    wrapper: 'bg-[#FDFBF7] border-[#3D3830]/14',
    thead: 'bg-[#F4EEE4] text-[#5C5449]',
    divider: 'divide-[#3D3830]/10',
    rowHover: 'hover:bg-[#FAF5EC]',
    drawer: 'bg-[#FAF7F2] border-t border-[#3D3830]/10',
  },
  sage: {
    wrapper: 'bg-[#FDFBF7] border-[#35674C]/22',
    thead: 'bg-[#DDE8D6] text-[#35674C]',
    divider: 'divide-[#35674C]/12',
    rowHover: 'hover:bg-[#F3F7F0]',
    drawer: 'bg-[#F5F9F2] border-t border-[#35674C]/14',
  },
  terracotta: {
    wrapper: 'bg-[#FDFBF7] border-[#A45E50]/24',
    thead: 'bg-[#EAD6CB] text-[#844539]',
    divider: 'divide-[#A45E50]/12',
    rowHover: 'hover:bg-[#FAF2EE]',
    drawer: 'bg-[#FAF3EF] border-t border-[#A45E50]/14',
  },
  caramel: {
    wrapper: 'bg-[#FDFBF7] border-[#92775B]/25',
    thead: 'bg-[#E9DDCA]/75 text-[#5C5449]',
    divider: 'divide-[#3D3830]/10',
    rowHover: 'hover:bg-[#F7F1E7]',
    drawer: 'bg-[#FAF7F2] border-t border-[#3D3830]/10',
  },
};

export const InsightsComparisonTable: React.FC<InsightsComparisonTableProps> = ({
  columns,
  rows,
  surfaceTone = 'parchment',
  emptyMessage = 'No items recorded for this section.',
  primaryHeader = 'Element',
  primaryColClassName = '',
  statusHeader,
  nowrapHeaders = false,
  defaultExpandedIds = [],
  highlightedRowId = null,
  interpretationContext,
}) => {
  const [expandedMap, setExpandedMap] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const id of defaultExpandedIds) {
      initial[id] = true;
    }
    if (highlightedRowId) {
      initial[highlightedRowId] = true;
    }
    return initial;
  });

  useEffect(() => {
    if (!highlightedRowId) return;
    setExpandedMap((prev) => (prev[highlightedRowId] ? prev : { ...prev, [highlightedRowId]: true }));
  }, [highlightedRowId]);

  const surface = SURFACE_CLASSES[surfaceTone];

  const hasRowDetails = (row: InsightsComparisonRow): boolean => {
    const cleanDetails = (row.astrologicalDetails || [])
      .map(stripRawFactPrefix)
      .filter(Boolean);
    return Boolean(
      row.insightSummary ||
        row.practicalGuidance ||
        cleanDetails.length > 0 ||
        (row.suggestedQuestions && row.suggestedQuestions.length > 0) ||
        row.exploreVideosUrl ||
        row.askCouncilUrl ||
        Boolean(row.whatItMeans && interpretationContext?.isVisible)
    );
  };

  const toggleRow = (id: string) => {
    setExpandedMap((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const anyExpandable = rows.some(hasRowDetails);
  const showStatusColumn = Boolean(
    statusHeader || rows.some((r) => Boolean(r.statusText || r.scoreText))
  );

  if (rows.length === 0) {
    return (
      <div
        className={`rounded-2xl border ${surface.wrapper} px-5 py-4 text-base text-[#5C5449] leading-relaxed`}
      >
        {emptyMessage}
      </div>
    );
  }

  const renderDrawerContent = (row: InsightsComparisonRow) => {
    const cleanDetails = (row.astrologicalDetails || [])
      .map(stripRawFactPrefix)
      .filter(Boolean);

    return (
      <div className={`px-4 py-4 sm:px-5 space-y-3 ${surface.drawer}`}>
        {row.verificationLabel && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5C5449]">
              {row.verificationLabel === 'AI Investigated' ||
              row.verificationLabel === 'AI Synthesis' ? (
                <Sparkles className="h-3.5 w-3.5 text-[#C0A36C]" />
              ) : (
                <ShieldCheck className="h-3.5 w-3.5 text-[#35674C]" />
              )}
              <span>{row.verificationLabel}</span>
            </span>
          </div>
        )}

        {row.insightSummary && (
          <p className="text-base text-[#3D3830] leading-relaxed">{row.insightSummary}</p>
        )}

        {row.practicalGuidance && (
          <div className="rounded-xl border border-[#3D3830]/12 bg-[#FDFBF7] px-3.5 py-2.5 text-base text-[#3D3830] leading-relaxed">
            <span className="font-semibold text-[#3D3830]">Guidance: </span>
            <span className="text-[#5C5449]">{row.practicalGuidance}</span>
          </div>
        )}

        {cleanDetails.length > 0 && (
          <div className="space-y-1.5 pt-1">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#8B8275]">
              Astrological Details
            </p>
            <ul className="space-y-1 text-sm text-[#5C5449] leading-relaxed">
              {cleanDetails.map((detail, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-[#92775B] mt-0.5" aria-hidden="true">
                    ·
                  </span>
                  <span>{detail}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {row.suggestedQuestions && row.suggestedQuestions.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {row.suggestedQuestions.slice(0, 2).map((sq, idx) => (
              <Link
                key={idx}
                to={sq.url}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-[#C0A36C]/45 bg-[#FDFBF7] px-3 py-1.5 text-xs font-medium text-[#3D3830] hover:bg-[#F5EBD6] transition-colors"
              >
                <MessageSquare className="h-3.5 w-3.5 text-[#92775B] shrink-0" />
                <span>{sq.label}</span>
              </Link>
            ))}
          </div>
        )}

        {(row.exploreVideosUrl ||
          row.askCouncilUrl ||
          (row.whatItMeans && interpretationContext?.isVisible)) &&
          (() => {
            const videosButton = row.exploreVideosUrl ? (
              <Link
                to={row.exploreVideosUrl}
                className={getObservatoryActionButtonClass({ role: 'videos', theme: 'ivory' })}
              >
                <PlayCircle
                  className={getObservatoryActionIconClass({ role: 'videos', theme: 'ivory' })}
                  aria-hidden="true"
                />
                <span>Explore Videos</span>
              </Link>
            ) : null;

            const askButton = row.askCouncilUrl ? (
              <Link
                to={row.askCouncilUrl}
                className={getObservatoryActionButtonClass({ role: 'council', theme: 'ivory' })}
              >
                <MessageSquare
                  className={getObservatoryActionIconClass({ role: 'council', theme: 'ivory' })}
                  aria-hidden="true"
                />
                <span>Ask Council</span>
              </Link>
            ) : null;

            if (row.whatItMeans && interpretationContext?.isVisible) {
              const scope = row.whatItMeans.scope || 'natal';
              const lookupKey = makeSubjectLookupKey({
                canonicalSubjectKey: row.whatItMeans.canonicalSubjectKey,
                scope,
                temporalIntervalKey: row.whatItMeans.temporalIntervalKey,
              });
              const initialStatus = interpretationContext.itemsByKey[lookupKey] || null;
              const costLabel = formatWhatItMeansCostLabel({
                policy: interpretationContext.policy,
                isPreviewMode: interpretationContext.isPreviewMode,
              });

              return (
                <div className="pt-1 min-w-0">
                  <WhatItMeansBlock
                    profileId={interpretationContext.profileId}
                    chartVersion={interpretationContext.chartVersion}
                    conventionsHash={interpretationContext.conventionsHash}
                    canonicalSubjectKey={row.whatItMeans.canonicalSubjectKey}
                    scope={scope}
                    temporalIntervalKey={row.whatItMeans.temporalIntervalKey}
                    subjectLabel={row.whatItMeans.subjectLabel}
                    subjectSummary={row.whatItMeans.subjectSummary}
                    themeVariant="ivory"
                    creditCostLabel={costLabel}
                    creditCost={interpretationContext.policy?.creditCost ?? null}
                    isAdminTestRun={Boolean(interpretationContext.policy?.isAdminTestRun)}
                    isPreviewMode={interpretationContext.isPreviewMode}
                    initialStatus={initialStatus}
                    onStatusChange={interpretationContext.onStatusChange}
                    leadingAction={videosButton}
                    trailingAction={askButton}
                  />
                </div>
              );
            }

            return (
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                {videosButton}
                {askButton}
              </div>
            );
          })()}
      </div>
    );
  };

  return (
    <div className={`rounded-2xl border overflow-hidden ${surface.wrapper}`}>
      {/* DESKTOP TABLE (md+): Multi-column aligned matrix */}
      <div className="relative hidden md:block overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className={`text-xs font-semibold uppercase tracking-[0.1em] ${surface.thead}`}>
              <th
                scope="col"
                className={`py-3 pl-4 pr-3 sm:pl-5 ${nowrapHeaders ? 'whitespace-nowrap' : ''} ${primaryColClassName}`}
              >
                {primaryHeader}
              </th>
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={`py-3 px-3 ${nowrapHeaders ? 'whitespace-nowrap' : ''} ${
                    col.align === 'right'
                      ? 'text-right'
                      : col.align === 'center'
                      ? 'text-center'
                      : 'text-left'
                  } ${col.className || ''}`}
                >
                  {col.label}
                </th>
              ))}
              {showStatusColumn && (
                <th
                  scope="col"
                  className={`py-3 px-3 text-right ${nowrapHeaders ? 'whitespace-nowrap' : ''}`}
                >
                  {statusHeader || 'Status'}
                </th>
              )}
              {anyExpandable && (
                <th scope="col" className="relative py-3 pl-2 pr-4 sm:pr-5 w-12 text-right">
                  <span className="sr-only">Details</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody className={`divide-y ${surface.divider}`}>
            {rows.map((row) => {
              const expandable = hasRowDetails(row);
              const isExpanded = Boolean(expandedMap[row.id]);
              const colSpan =
                1 + columns.length + (showStatusColumn ? 1 : 0) + (anyExpandable ? 1 : 0);
              const tone = row.statusTone || 'neutral';
              const isHighlighted = Boolean(highlightedRowId && row.id === highlightedRowId);

              return (
                <React.Fragment key={row.id}>
                  <tr
                    id={row.id}
                    className={`transition-colors ${
                      isHighlighted ? 'bg-[#F5EBD6]/55' : surface.rowHover
                    } ${expandable ? 'cursor-pointer' : ''}`}
                    onClick={expandable ? () => toggleRow(row.id) : undefined}
                  >
                    <td className={`py-3.5 pl-4 pr-3 sm:pl-5 align-top ${primaryColClassName}`}>
                      <div className="flex items-start gap-2.5 min-w-0">
                        {row.accentColor && (
                          <span
                            className="mt-1.5 h-2.5 w-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: row.accentColor }}
                            aria-hidden="true"
                          />
                        )}
                        <div className="min-w-0">
                          <div className="font-semibold text-base text-[#3D3830] leading-snug">
                            {row.primary}
                          </div>
                          {row.primarySubtext && (
                            <div className="text-sm text-[#5C5449] mt-0.5 leading-snug">
                              {row.primarySubtext}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>

                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={`py-3.5 px-3 align-top text-sm text-[#3D3830] leading-relaxed ${
                          col.align === 'right'
                            ? 'text-right tabular-nums'
                            : col.align === 'center'
                            ? 'text-center'
                            : 'text-left'
                        } ${col.className || ''}`}
                      >
                        {row.cells[col.key] ?? '—'}
                      </td>
                    ))}

                    {showStatusColumn && (
                      <td className="py-3.5 px-3 align-top text-right whitespace-nowrap">
                        <div className="inline-flex flex-col items-end gap-1">
                          {row.statusText && (
                            <span
                              className={`inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${STATUS_TONE_CLASSES[tone]}`}
                            >
                              {row.statusText}
                            </span>
                          )}
                          {row.scoreText && (
                            <span className="font-mono tabular-nums text-xs font-semibold text-[#5C5449]">
                              {row.scoreText}
                            </span>
                          )}
                        </div>
                      </td>
                    )}

                    {anyExpandable && (
                      <td className="py-2.5 pl-2 pr-4 sm:pr-5 align-middle text-right">
                        {expandable ? (
                          <button
                            type="button"
                            aria-expanded={isExpanded}
                            aria-label={`${isExpanded ? 'Collapse' : 'Expand'} details for ${row.primary}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleRow(row.id);
                            }}
                            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-[#5C5449] hover:text-[#3D3830] hover:bg-[#3D3830]/6 transition-colors cursor-pointer"
                          >
                            {isExpanded ? (
                              <ChevronUp className="h-4 w-4" />
                            ) : (
                              <ChevronDown className="h-4 w-4" />
                            )}
                          </button>
                        ) : null}
                      </td>
                    )}
                  </tr>

                  {expandable && isExpanded && (
                    <tr>
                      <td colSpan={colSpan} className="p-0">
                        {renderDrawerContent(row)}
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* MOBILE TABLE (<768px): Scannable 3-column grid (Entity | Key Fact | Status + Chevron) */}
      <div className={`md:hidden divide-y ${surface.divider}`}>
        <div
          className={`grid grid-cols-12 gap-2 px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.09em] ${surface.thead}`}
        >
          <div className="col-span-4 min-w-0">{primaryHeader}</div>
          <div className="col-span-4 min-w-0">Key Fact</div>
          <div className="col-span-4 min-w-0 text-right">{statusHeader || 'Status'}</div>
        </div>

        {rows.map((row) => {
          const expandable = hasRowDetails(row);
          const isExpanded = Boolean(expandedMap[row.id]);
          const tone = row.statusTone || 'neutral';
          const isHighlighted = Boolean(highlightedRowId && row.id === highlightedRowId);

          return (
            <div key={row.id} id={`${row.id}-mobile`}>
              {expandable ? (
                <button
                  type="button"
                  aria-expanded={isExpanded}
                  onClick={() => toggleRow(row.id)}
                  className={`w-full min-h-[52px] grid grid-cols-12 gap-2 items-center px-3 py-3 text-left transition-colors cursor-pointer ${
                    isHighlighted ? 'bg-[#F5EBD6]/55' : surface.rowHover
                  }`}
                >
                  <div className="col-span-4 min-w-0 flex items-start gap-1.5">
                    {row.accentColor && (
                      <span
                        className="mt-1.5 h-2 w-2 rounded-full shrink-0"
                        style={{ backgroundColor: row.accentColor }}
                        aria-hidden="true"
                      />
                    )}
                    <div className="min-w-0">
                      <span className="block font-semibold text-sm text-[#3D3830] leading-snug break-words">
                        {row.primary}
                      </span>
                      {row.primarySubtext && (
                        <span className="block text-xs text-[#5C5449] leading-snug break-words">
                          {row.primarySubtext}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="col-span-4 min-w-0 text-sm text-[#3D3830] leading-snug break-words">
                    {row.mobileKeyFact}
                  </div>

                  <div className="col-span-4 flex items-center justify-end gap-1 min-w-0">
                    <div className="flex flex-col items-end gap-0.5 min-w-0 max-w-full">
                      {row.statusText && (
                        <span
                          className={`inline-block max-w-full break-words rounded-md px-1.5 py-0.5 text-[11px] font-semibold leading-tight text-right ${STATUS_TONE_CLASSES[tone]}`}
                        >
                          {row.statusText}
                        </span>
                      )}
                      {row.scoreText && (
                        <span className="font-mono tabular-nums text-[11px] font-semibold text-[#5C5449]">
                          {row.scoreText}
                        </span>
                      )}
                    </div>
                    <span className="text-[#5C5449] shrink-0 pl-0.5" aria-hidden="true">
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </span>
                  </div>
                </button>
              ) : (
                <div className="grid grid-cols-12 gap-2 items-center px-3 py-3">
                  <div className="col-span-4 min-w-0 flex items-start gap-1.5">
                    {row.accentColor && (
                      <span
                        className="mt-1.5 h-2 w-2 rounded-full shrink-0"
                        style={{ backgroundColor: row.accentColor }}
                        aria-hidden="true"
                      />
                    )}
                    <span className="font-semibold text-sm text-[#3D3830] leading-snug break-words">
                      {row.primary}
                    </span>
                  </div>
                  <div className="col-span-4 min-w-0 text-sm text-[#3D3830] leading-snug break-words">
                    {row.mobileKeyFact}
                  </div>
                  <div className="col-span-4 flex flex-col items-end gap-0.5 min-w-0 max-w-full">
                    {row.statusText && (
                      <span
                        className={`inline-block max-w-full break-words rounded-md px-1.5 py-0.5 text-[11px] font-semibold leading-tight text-right ${STATUS_TONE_CLASSES[tone]}`}
                      >
                        {row.statusText}
                      </span>
                    )}
                    {row.scoreText && (
                      <span className="font-mono tabular-nums text-[11px] font-semibold text-[#5C5449]">
                        {row.scoreText}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {expandable && isExpanded && renderDrawerContent(row)}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default InsightsComparisonTable;
