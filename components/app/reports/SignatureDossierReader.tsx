import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ArrowRight, BookOpen, Compass, Info } from 'lucide-react';
import type {
  DossierCalloutBlock,
  DossierChapter,
  DossierTimingBlock,
  ParsedSignatureDossier,
} from '../../../lib/signatureDossier';
import type { ChatFontSize } from '../ChatSettingsModal';

export type DossierViewMode = 'full' | 'personal';

export interface TimingBarMetrics {
  hasExactRange: boolean;
  startMs: number | null;
  endMs: number | null;
  subStartPct: number | null;
  subWidthPct: number | null;
  todayPct: number | null;
  isTodayInside: boolean;
}

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatDossierIsoDate(iso: string | null): string | null {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split('-').map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  return `${d} ${MONTH_SHORT[m - 1]} ${y}`;
}

export function formatTimingTierLabel(tier: DossierTimingBlock['tier']): string {
  switch (tier) {
    case 'mahadasha':
      return 'Major chapter';
    case 'antardasha':
      return 'Active sub-chapter';
    case 'pratyantardasha':
      return 'Focused phase';
    default:
      return 'Timing window';
  }
}

function parseUtcMidnightMs(iso: string | null): number | null {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split('-').map(Number);
  const ms = Date.UTC(y, m - 1, d);
  return Number.isFinite(ms) ? ms : null;
}

/**
 * Computes proportional bar geometry strictly from exact ISO dates.
 * Returns `hasExactRange: false` if dates are missing or inverted — never fabricates ranges.
 */
export function computeTimingBarMetrics(
  timing: Pick<DossierTimingBlock, 'startIso' | 'endIso' | 'subStartIso' | 'subEndIso'>,
  todayIso: string = new Date().toISOString().slice(0, 10)
): TimingBarMetrics {
  const startMs = parseUtcMidnightMs(timing.startIso);
  const endMs = parseUtcMidnightMs(timing.endIso);
  if (startMs === null || endMs === null || endMs <= startMs) {
    return {
      hasExactRange: false,
      startMs,
      endMs,
      subStartPct: null,
      subWidthPct: null,
      todayPct: null,
      isTodayInside: false,
    };
  }

  const span = endMs - startMs;
  const subStartMs = parseUtcMidnightMs(timing.subStartIso);
  const subEndMs = parseUtcMidnightMs(timing.subEndIso);
  let subStartPct: number | null = null;
  let subWidthPct: number | null = null;
  if (subStartMs !== null && subEndMs !== null && subEndMs > subStartMs) {
    const clampedStart = Math.max(startMs, Math.min(endMs, subStartMs));
    const clampedEnd = Math.max(startMs, Math.min(endMs, subEndMs));
    if (clampedEnd > clampedStart) {
      subStartPct = ((clampedStart - startMs) / span) * 100;
      subWidthPct = Math.max(2, ((clampedEnd - clampedStart) / span) * 100);
    }
  }

  const todayMs = parseUtcMidnightMs(todayIso);
  const isTodayInside = todayMs !== null && todayMs >= startMs && todayMs <= endMs;
  const todayPct = isTodayInside && todayMs !== null ? ((todayMs - startMs) / span) * 100 : null;

  return {
    hasExactRange: true,
    startMs,
    endMs,
    subStartPct,
    subWidthPct,
    todayPct,
    isTodayInside,
  };
}

export function buildChapterFollowupPrompt(reportName: string, chapterTitle: string): string {
  const cleanReport = reportName.trim() || 'Instant Clarity dossier';
  const cleanChapter = chapterTitle.trim();
  return `I'd like to discuss "${cleanChapter}" from my ${cleanReport} dossier in greater depth. Can you help me unpack what this means practically and answer a follow-up question?`;
}

export function stripDuplicateLeadingTitle(preamble: string, reportTitle?: string | null): string {
  const clean = (preamble || '').trim();
  if (!clean || !reportTitle?.trim()) return clean;
  const norm = (s: string) =>
    s
      .replace(/\*\*|\*|`|_/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  const titleNorm = norm(reportTitle);
  if (!titleNorm) return clean;
  const lines = clean.replace(/\r\n/g, '\n').split('\n');
  let i = 0;
  while (i < lines.length && !lines[i].trim()) i++;
  if (i < lines.length && /^#\s+/.test(lines[i].trim())) {
    const headingNorm = norm(lines[i].trim().replace(/^#\s+/, ''));
    if (
      headingNorm &&
      (headingNorm === titleNorm ||
        headingNorm.includes(titleNorm) ||
        titleNorm.includes(headingNorm))
    ) {
      lines.splice(i, 1);
      while (i < lines.length && !lines[i].trim()) lines.splice(i, 1);
      return lines.join('\n').trim();
    }
  }
  return clean;
}

function getBodySizeClasses(fontSize: ChatFontSize): {
  prose: string;
  list: string;
  callout: string;
  table: string;
} {
  switch (fontSize) {
    case 'sm':
      return {
        prose: 'text-[16px] sm:text-[16.5px] leading-[1.74]',
        list: 'text-[15.5px] sm:text-[16px] leading-[1.72]',
        callout: 'text-[14.5px] sm:text-[15px] leading-[1.68]',
        table: 'text-[12.5px] sm:text-[13px]',
      };
    case 'lg':
      return {
        prose: 'text-[18.5px] sm:text-[20.5px] leading-[1.76]',
        list: 'text-[18px] sm:text-[19.5px] leading-[1.74]',
        callout: 'text-[16px] sm:text-[17px] leading-[1.7]',
        table: 'text-[13.5px] sm:text-[14.5px]',
      };
    default:
      return {
        prose: 'text-[17.5px] sm:text-[18.5px] leading-[1.75]',
        list: 'text-[17px] sm:text-[18px] leading-[1.74]',
        callout: 'text-[15px] sm:text-[15.5px] leading-[1.68]',
        table: 'text-[13px] sm:text-[13.5px]',
      };
  }
}

const DossierMarkdown: React.FC<{
  content: string;
  fontSize: ChatFontSize;
  variant?: 'default' | 'reading' | 'foundations' | 'callout';
}> = ({ content, fontSize, variant = 'default' }) => {
  const sizes = getBodySizeClasses(fontSize);
  const bodyTextClass = variant === 'callout' ? sizes.callout : sizes.prose;
  const textColorClass =
    variant === 'foundations' ? 'text-[#3D3830]' : 'text-[#332E27]';

  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        h1: ({ children }) => (
          <h2 className="font-cc-recoleta text-[28px] sm:text-[34px] font-medium tracking-[-0.015em] text-[#3D3830] leading-[1.2] pt-2 pb-2 border-b border-[#3D3830]/10">
            {children}
          </h2>
        ),
        h2: ({ children }) => (
          <h3 className="font-cc-recoleta text-[24px] sm:text-[28px] font-medium tracking-[-0.012em] text-[#3D3830] leading-[1.25] pt-4">
            {children}
          </h3>
        ),
        h3: ({ children }) => (
          <h4 className="font-cc-display text-[20px] sm:text-[22px] font-semibold tracking-[-0.015em] text-[#3D3830] leading-[1.32] pt-3">
            {children}
          </h4>
        ),
        h4: ({ children }) => (
          <h5 className="font-cc-display text-[17px] sm:text-[18px] font-semibold text-[#3D3830] leading-[1.35] pt-2">
            {children}
          </h5>
        ),
        p: ({ children }) => (
          <p className={`${bodyTextClass} ${textColorClass} font-normal`}>{children}</p>
        ),
        ul: ({ children }) => (
          <ul className={`list-disc pl-5 sm:pl-6 space-y-2 ${variant === 'callout' ? sizes.callout : sizes.list} ${textColorClass}`}>
            {children}
          </ul>
        ),
        ol: ({ children }) => (
          <ol className={`list-decimal pl-5 sm:pl-6 space-y-2 ${variant === 'callout' ? sizes.callout : sizes.list} ${textColorClass}`}>
            {children}
          </ol>
        ),
        li: ({ children }) => <li className="pl-0.5">{children}</li>,
        strong: ({ children }) => (
          <strong className="font-semibold text-[#2E2922]">{children}</strong>
        ),
        em: ({ children }) => <em className="italic text-[#4D453B]">{children}</em>,
        hr: () => <hr className="my-6 border-0 border-t border-[#3D3830]/10" />,
        blockquote: ({ children }) => (
          <blockquote className="my-4 border-l-2 border-[#B8965A]/75 pl-4 sm:pl-5 py-1 text-[#5C5449] italic">
            {children}
          </blockquote>
        ),
        code: ({ children }) => (
          <code className="rounded-md bg-[#EFEAE0] px-1.5 py-0.5 text-[0.88em] text-[#3D3830] font-mono">
            {children}
          </code>
        ),
        table: ({ children }) => (
          <div className="my-5 overflow-x-auto rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2]">
            <table className={`w-full min-w-[420px] ${sizes.table} text-left border-collapse`}>
              {children}
            </table>
          </div>
        ),
        thead: ({ children }) => (
          <thead className="bg-[#EFEAE0] text-[#3D3830]">{children}</thead>
        ),
        th: ({ children }) => (
          <th className="px-3.5 sm:px-4 py-2.5 font-semibold border-b border-[#3D3830]/12 whitespace-nowrap">
            {children}
          </th>
        ),
        td: ({ children }) => (
          <td className="px-3.5 sm:px-4 py-2.5 border-b border-[#3D3830]/8 text-[#4E463B] align-top tabular-nums">
            {children}
          </td>
        ),
      }}
    >
      {content}
    </ReactMarkdown>
  );
};

const DossierTimingBar: React.FC<{ timing: DossierTimingBlock; todayIso: string }> = ({
  timing,
  todayIso,
}) => {
  const metrics = computeTimingBarMetrics(timing, todayIso);
  const startLabel = formatDossierIsoDate(timing.startIso);
  const endLabel = formatDossierIsoDate(timing.endIso);
  const subStartLabel = formatDossierIsoDate(timing.subStartIso);
  const subEndLabel = formatDossierIsoDate(timing.subEndIso);

  return (
    <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2]/90 px-4 sm:px-5 py-4 space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="min-w-0 space-y-0.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8B7355]">
            {formatTimingTierLabel(timing.tier)}
          </p>
          <p className="text-[15px] sm:text-base font-semibold text-[#3D3830] break-words">
            {timing.label}
          </p>
        </div>
        {(startLabel || endLabel) && (
          <p className="text-xs font-mono tabular-nums text-[#6E665B] shrink-0">
            {startLabel || 'Start'}
            {endLabel ? ` – ${endLabel}` : ''}
          </p>
        )}
      </div>

      {metrics.hasExactRange && (
        <div className="space-y-2 pt-0.5">
          <div
            dir="ltr"
            className="relative h-2.5 w-full rounded-full bg-[#E8E0D1]"
            role="img"
            aria-label={`${timing.label}: ${startLabel} to ${endLabel}${metrics.isTodayInside ? ', today is inside this period' : ''}`}
          >
            <div className="absolute inset-0 rounded-full bg-gradient-to-r from-[#3D3830]/16 via-[#B8965A]/24 to-[#3D3830]/14" />
            {metrics.subStartPct !== null && metrics.subWidthPct !== null && (
              <div
                className="absolute top-0 bottom-0 rounded-full bg-[#B8965A]/65"
                style={{
                  left: `${metrics.subStartPct}%`,
                  width: `${metrics.subWidthPct}%`,
                }}
              />
            )}
            {metrics.todayPct !== null && (
              <span
                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 flex h-4 w-4 items-center justify-center"
                style={{ left: `${metrics.todayPct}%` }}
                title="Today"
              >
                <span className="h-4 w-4 rounded-full bg-[#B8965A]/28" />
                <span className="absolute h-2.5 w-2.5 rounded-full bg-[#B8965A] ring-2 ring-[#FAF7F2]" />
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[#6E665B]">
            <div className="flex flex-wrap items-center gap-3">
              {metrics.isTodayInside && (
                <span className="inline-flex items-center gap-1.5 font-medium text-[#6B5430]">
                  <span className="h-2 w-2 rounded-full bg-[#B8965A]" aria-hidden="true" />
                  <span>You are here</span>
                </span>
              )}
              {timing.subLabel && (
                <span className="text-[#5C5449]">
                  {timing.subLabel}
                  {subStartLabel && subEndLabel ? ` (${subStartLabel} – ${subEndLabel})` : ''}
                </span>
              )}
            </div>
            <span className="text-[11px] text-[#6E665B]">
              Planetary periods indicate themes, not guaranteed events.
            </span>
          </div>
        </div>
      )}

      {timing.note && (
        <p className="text-[14px] leading-[1.6] text-[#5C5449]">{timing.note}</p>
      )}
    </div>
  );
};

const DossierCallout: React.FC<{ callout: DossierCalloutBlock; fontSize: ChatFontSize }> = ({
  callout,
  fontSize,
}) => {
  const toneClass =
    callout.tone === 'caution'
      ? 'border-[#7A3E36]/20 bg-[#FAF2F0]/80'
      : callout.tone === 'guidance'
      ? 'border-[#2D6A4F]/18 bg-[#F4F7F4]/85'
      : callout.tone === 'highlight'
      ? 'border-[#B8965A]/28 bg-[#F7F1E5]/85'
      : 'border-[#3D3830]/12 bg-[#F4EFE6]/70';

  const titleColor =
    callout.tone === 'caution'
      ? 'text-[#7A3E36]'
      : callout.tone === 'guidance'
      ? 'text-[#2D6A4F]'
      : 'text-[#6B5430]';

  return (
    <aside className={`rounded-2xl border px-5 py-4 space-y-2 ${toneClass}`}>
      {callout.title && (
        <div className={`flex items-center gap-2 text-xs font-semibold tracking-[0.02em] ${titleColor}`}>
          {callout.tone === 'guidance' ? (
            <Compass className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          )}
          <span>{callout.title}</span>
        </div>
      )}
      {callout.body && (
        <div className="space-y-2.5">
          <DossierMarkdown content={callout.body} fontSize={fontSize} variant="callout" />
        </div>
      )}
    </aside>
  );
};

interface SignatureDossierReaderProps {
  parsed: ParsedSignatureDossier;
  reportTitle?: string;
  viewMode: DossierViewMode;
  fontSize: ChatFontSize;
  dir: 'ltr' | 'rtl';
  lang: string;
  fontFamily?: string;
  todayIso?: string;
  onDiscussChapter?: (chapter: DossierChapter) => void;
  discussingChapterId?: string | null;
}

const SignatureDossierReader: React.FC<SignatureDossierReaderProps> = ({
  parsed,
  reportTitle,
  viewMode,
  fontSize,
  dir,
  lang,
  fontFamily,
  todayIso = new Date().toISOString().slice(0, 10),
  onDiscussChapter,
  discussingChapterId = null,
}) => {
  const showFoundations = viewMode === 'full';
  const visiblePreamble = stripDuplicateLeadingTitle(parsed.preamble, reportTitle);

  return (
    <article
      dir={dir}
      lang={lang}
      style={fontFamily ? { fontFamily } : undefined}
      className={`min-w-0 space-y-10 sm:space-y-14 ${dir === 'rtl' ? 'text-right' : 'text-left'}`}
    >
      {/* Preamble / Overview (leading duplicate H1 stripped to match cover) */}
      {visiblePreamble && (
        <div className="space-y-4 pb-6 border-b border-[#3D3830]/10">
          <DossierMarkdown content={visiblePreamble} fontSize={fontSize} />
        </div>
      )}

      {/* Chapters */}
      {parsed.chapters.map((chapter, idx) => {
        const hasStructuredLayers = Boolean(
          chapter.reading || chapter.foundations || chapter.timings.length > 0 || chapter.callouts.length > 0
        );
        const chapterLabel = chapter.number
          ? `Chapter ${chapter.number}`
          : parsed.isStructured
          ? `Chapter ${String(idx + 1).padStart(2, '0')}`
          : null;

        return (
          <section
            key={chapter.id}
            id={chapter.id}
            data-dossier-chapter-id={chapter.id}
            className="scroll-mt-24 space-y-6 pb-10 sm:pb-12 border-b border-[#3D3830]/10 last:border-b-0 last:pb-2"
          >
            {/* Chapter Title Block */}
            <header className="space-y-2">
              {(chapterLabel || chapter.subtitle) && (
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
                  {chapterLabel}
                  {chapterLabel && chapter.subtitle ? ' · ' : ''}
                  {chapter.subtitle ? (
                    <span className="normal-case tracking-[0.02em] font-medium text-[#6E665B]">
                      {chapter.subtitle}
                    </span>
                  ) : null}
                </p>
              )}
              <h2 className="font-cc-recoleta text-[27px] sm:text-[32px] font-medium tracking-[-0.014em] text-[#3D3830] leading-[1.2] text-balance">
                {chapter.title}
              </h2>
            </header>

            {parsed.isStructured && hasStructuredLayers ? (
              <div className="space-y-7">
                {/* Layer 1 — Personal Interpretation (elevated parchment/ivory card, NO generic label) */}
                {(chapter.reading || chapter.timings.length > 0) && (
                  <div className="rounded-[24px] sm:rounded-[28px] border border-[#3D3830]/10 bg-gradient-to-b from-[#FFFFFF] to-[#F8F3E9] p-5 sm:p-8 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_8px_28px_-18px_rgba(61,56,48,0.22)] space-y-5">
                    {chapter.reading?.headline && (
                      <h3 className="font-cc-recoleta text-[22px] sm:text-[26px] font-medium text-[#3D3830] leading-[1.28] text-balance">
                        {chapter.reading.headline}
                      </h3>
                    )}

                    {chapter.timings.length > 0 && (
                      <div className="space-y-3">
                        {chapter.timings.map((timing, tIdx) => (
                          <DossierTimingBar
                            key={`${chapter.id}-timing-${tIdx}`}
                            timing={timing}
                            todayIso={todayIso}
                          />
                        ))}
                      </div>
                    )}

                    {chapter.reading?.body && (
                      <div className="space-y-4">
                        <DossierMarkdown
                          content={chapter.reading.body}
                          fontSize={fontSize}
                          variant="reading"
                        />
                      </div>
                    )}
                  </div>
                )}

                {/* Any loose chapter body outside structured blocks — never dropped */}
                {chapter.body && (
                  <div className="space-y-4">
                    <DossierMarkdown content={chapter.body} fontSize={fontSize} />
                  </div>
                )}

                {/* Layer 2 — Astrological Foundations (visible by default under Full Dossier) */}
                {chapter.foundations && showFoundations && (
                  <div className="pt-2 space-y-4">
                    <div className="flex items-center gap-2.5 pb-2.5 border-b border-[#3D3830]/12">
                      <BookOpen className="h-4 w-4 text-[#8B7355] shrink-0" aria-hidden="true" />
                      <h3 className="font-cc-display text-[19px] sm:text-[22px] font-semibold tracking-[-0.015em] text-[#3D3830]">
                        {chapter.foundations.title || 'The astrological foundations'}
                      </h3>
                    </div>
                    <div className="space-y-4">
                      <DossierMarkdown
                        content={chapter.foundations.body}
                        fontSize={fontSize}
                        variant="foundations"
                      />
                    </div>
                  </div>
                )}

                {/* Extra sections (preserved if model emitted >1 reading/foundations block) */}
                {chapter.extraSections.map((extra, eIdx) => (
                  <div key={`${chapter.id}-extra-${eIdx}`} className="pt-2 space-y-3">
                    <h4 className="font-cc-display text-[18px] sm:text-[20px] font-semibold text-[#3D3830]">
                      {extra.heading}
                    </h4>
                    <div className="space-y-4">
                      <DossierMarkdown content={extra.body} fontSize={fontSize} />
                    </div>
                  </div>
                ))}

                {/* Callouts */}
                {chapter.callouts.length > 0 && (
                  <div className="space-y-3 pt-1">
                    {chapter.callouts.map((callout, cIdx) => (
                      <DossierCallout
                        key={`${chapter.id}-callout-${cIdx}`}
                        callout={callout}
                        fontSize={fontSize}
                      />
                    ))}
                  </div>
                )}
              </div>
            ) : (
              /* Legacy unstructured report section — upgraded typography & clean measure */
              <div className="space-y-4">
                {chapter.body && (
                  <DossierMarkdown content={chapter.body} fontSize={fontSize} />
                )}
              </div>
            )}

            {/* Subtle chapter discussion trigger */}
            {onDiscussChapter && (
              <div className="pt-1 flex justify-end">
                <button
                  type="button"
                  disabled={discussingChapterId === chapter.id}
                  onClick={() => onDiscussChapter(chapter)}
                  className="group inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#6B5430] hover:text-[#3D3830] transition-colors disabled:opacity-55 cursor-pointer cc-focus-ring rounded-lg px-2 py-1"
                >
                  <span>
                    {discussingChapterId === chapter.id
                      ? 'Opening conversation…'
                      : 'Discuss this chapter'}
                  </span>
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </button>
              </div>
            )}
          </section>
        );
      })}

      {/* Closing prose */}
      {parsed.closing && (
        <div className="pt-2 space-y-4">
          <DossierMarkdown content={parsed.closing} fontSize={fontSize} />
        </div>
      )}
    </article>
  );
};

export default SignatureDossierReader;
