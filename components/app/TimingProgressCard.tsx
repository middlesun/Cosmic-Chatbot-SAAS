import React from 'react';
import { ArrowRight } from 'lucide-react';
import type { TimingProgressWidget } from './chatTypes';

export const TIMING_BAR_TOKEN_RE = /\[\[?TIMING_BAR\s*:\s*([a-z0-9_]+)\s*\]?\]/gi;
export const TIMING_BAR_ANY_RE = /\[\[?TIMING_BAR\s*:[^\]]*\]?\]?/gi;

export const stripTimingBarTokens = (text: string): string => {
  const codeBlocks: string[] = [];
  let working = text.replace(/```[\s\S]*?```/g, (match) => {
    const idx = codeBlocks.length;
    codeBlocks.push(match);
    return `__CC_STRIP_CODE_${idx}__`;
  });
  working = working.replace(TIMING_BAR_ANY_RE, '');
  working = working.replace(/[ \t]{2,}/g, ' ');
  working = working.replace(/\n{3,}/g, '\n\n');
  if (codeBlocks.length > 0) {
    working = working.replace(/__CC_STRIP_CODE_(\d+)__/g, (_, i) => codeBlocks[Number(i)] || '');
  }
  return working.trimEnd();
};

export type MarkdownTimingSegment =
  | { kind: 'markdown'; text: string }
  | { kind: 'widget'; widget: TimingProgressWidget };

export const splitMarkdownWithTimingWidgets = (
  markdown: string,
  widgetMap: Map<string, TimingProgressWidget>
): MarkdownTimingSegment[] => {
  const codeBlocks: string[] = [];
  const protectedMd = markdown.replace(/```[\s\S]*?```/g, (match) => {
    const idx = codeBlocks.length;
    codeBlocks.push(match);
    return `__CC_WIDGET_CODE_${idx}__`;
  });

  const restoreCode = (chunk: string) =>
    codeBlocks.length > 0
      ? chunk.replace(/__CC_WIDGET_CODE_(\d+)__/g, (_, i) => codeBlocks[Number(i)] || '')
      : chunk;

  const segments: MarkdownTimingSegment[] = [];
  const pushMarkdown = (raw: string) => {
    const cleaned = restoreCode(raw)
      .replace(TIMING_BAR_ANY_RE, ' ')
      .replace(/[ \t]{2,}/g, ' ')
      .replace(/ +([,.;:!?])/g, '$1')
      .trim();
    if (!cleaned) return;
    const prev = segments[segments.length - 1];
    if (prev && prev.kind === 'markdown') {
      prev.text = `${prev.text}\n\n${cleaned}`;
    } else {
      segments.push({ kind: 'markdown', text: cleaned });
    }
  };

  let lastIdx = 0;
  TIMING_BAR_TOKEN_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = TIMING_BAR_TOKEN_RE.exec(protectedMd)) !== null) {
    if (match.index > lastIdx) {
      pushMarkdown(protectedMd.slice(lastIdx, match.index));
    }
    const tokenId = match[1]?.toLowerCase();
    const widget = tokenId ? widgetMap.get(tokenId) : undefined;
    if (widget) {
      segments.push({ kind: 'widget', widget });
    }
    lastIdx = match.index + match[0].length;
  }

  if (lastIdx < protectedMd.length) {
    pushMarkdown(protectedMd.slice(lastIdx));
  }

  return segments;
};

export const TimingProgressBar: React.FC<{
  widget: TimingProgressWidget;
  inCard: boolean;
  numericFontClass?: string;
}> = ({ widget, inCard, numericFontClass = 'font-mono tabular-nums' }) => {
  const pct = Math.max(0, Math.min(100, Math.round(widget.current.percentElapsed)));
  const daysLeft = Math.max(0, Math.round(widget.current.daysLeft));

  return (
    <div
      className={`my-2.5 rounded-xl border border-[#3D3830]/12 ${
        inCard ? 'bg-[#FAF7F2]/95' : 'bg-[#FDFBF7]'
      } px-3.5 py-3 shadow-[0_1px_2px_rgba(61,56,48,0.03)] min-w-0 max-w-full`}
      role="region"
      aria-label={`${widget.title}: ${widget.current.label}`}
    >
      <div className="flex items-center justify-between gap-2 mb-2 min-w-0">
        <span className="text-[10px] font-semibold uppercase tracking-[0.11em] text-[#8B8275] truncate">
          {widget.title}
        </span>
      </div>

      {/* 3-Step Stepper: [ Previous ] ---> [ Highlighted Current ] ---> [ Next ] */}
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1.25fr)_auto_minmax(0,1fr)] items-center gap-1.5 sm:gap-2 mb-2.5 min-w-0">
        <div className="min-w-0 flex items-center gap-1.5 text-[11px] leading-tight text-[#8B8275]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#8B8275]/45 shrink-0" />
          <span className="line-clamp-2 break-words" title={widget.previous.label}>
            {widget.previous.label}
          </span>
        </div>

        <ArrowRight className="h-3 w-3 text-[#8B8275]/65 shrink-0" aria-hidden="true" />

        <div className="min-w-0 flex flex-col items-center text-center rounded-lg border border-[#B8965A]/35 bg-[#F1ECE3]/75 px-2 py-1">
          <div className="flex items-center justify-center gap-1.5 max-w-full min-w-0">
            <span className="h-2 w-2 rounded-full bg-[#B8965A] ring-2 ring-[#B8965A]/25 shrink-0" />
            <span
              className="text-xs font-semibold leading-tight text-[#3D3830] line-clamp-2 break-words"
              title={widget.current.label}
            >
              {widget.current.label}
            </span>
          </div>
          <span
            className={`${numericFontClass} text-[10px] text-[#5C5449] leading-tight mt-0.5 truncate max-w-full`}
          >
            {widget.current.startDisplay}
          </span>
        </div>

        <ArrowRight className="h-3 w-3 text-[#8B8275]/65 shrink-0" aria-hidden="true" />

        <div className="min-w-0 flex items-center justify-end gap-1.5 text-[11px] leading-tight text-[#8B8275] text-right">
          <span className="line-clamp-2 break-words" title={widget.next.label}>
            {widget.next.label}
          </span>
          <span className="h-1.5 w-1.5 rounded-full bg-[#8B8275]/45 shrink-0" />
        </div>
      </div>

      {/* Progress Track */}
      <div
        className="h-1.5 w-full rounded-full bg-[#EAE3D7] overflow-hidden"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${widget.current.label} progress`}
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#B8965A] to-[#4A453D] transition-[width] duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="mt-1.5 flex items-center justify-between gap-2 text-[10.5px] text-[#5C5449]">
        <span className={`${numericFontClass} font-medium text-[#3D3830]`}>
          {pct}% complete · {daysLeft.toLocaleString()} {daysLeft === 1 ? 'day' : 'days'} left
        </span>
        <span className={`${numericFontClass} text-[#8B8275] truncate`}>
          Until {widget.current.endDisplay}
        </span>
      </div>
    </div>
  );
};
