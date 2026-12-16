import React from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Compass,
  Info,
  ShieldCheck,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import type {
  IntentLensCatalogItem,
  IntradayDayBundle,
  K08KernelDomainId,
  TimeTrackerDomainId,
  TimelineMomentSlice,
} from '../../../lib/timeTrackerTypes';
import { buildAskCouncilUrl } from '../../../lib/vimshottariHelpers';

interface MomentInspectorCardProps {
  moment: TimelineMomentSlice;
  intradayBundle: IntradayDayBundle;
  mode: 'plain' | 'telemetry';
  onChangeMode: (mode: 'plain' | 'telemetry') => void;
  profileId?: string | null;
  isPreviewSimulation: boolean;
  terminology: 'everyday' | 'practitioner';
  activeLens: IntentLensCatalogItem | undefined;
  focusedDomainId: TimeTrackerDomainId | null;
  onInspectDeepWindow: (targetDateIso: string, domainId?: K08KernelDomainId) => void;
}

export const MomentInspectorCard: React.FC<MomentInspectorCardProps> = ({
  moment,
  intradayBundle,
  mode,
  onChangeMode,
  profileId,
  isPreviewSimulation,
  terminology,
  activeLens,
  focusedDomainId,
  onInspectDeepWindow,
}) => {
  const isPractitioner = terminology === 'practitioner';
  const orderedDomains = Object.values(moment.domainSnapshots).sort(
    (a, b) => b.supportBandPct - a.supportBandPct
  );
  const topTwo = orderedDomains.slice(0, 2);

  const selectedDomainSnapshot = focusedDomainId
    ? moment.domainSnapshots[focusedDomainId]
    : activeLens && activeLens.id !== 'all'
    ? moment.domainSnapshots[activeLens.relevantDomains[0]]
    : topTwo[0];

  const inspectDomainK08Id =
    selectedDomainSnapshot?.k08DomainId || activeLens?.primaryK08DomainId || 'career';

  const askPrompt = `In my Time Tracker for ${moment.localDateIso} (${moment.localTimeLabel}) in ${intradayBundle.location.label}, my active 5-level Dasha is ${moment.dashaStack.md}–${moment.dashaStack.ad}–${moment.dashaStack.pd}${
    moment.dashaStack.sd ? `–${moment.dashaStack.sd}` : ''
  } with Moon in ${moment.moonSign} (${moment.moonNakshatra}, H${moment.moonHouseFromLagna})${
    moment.activeHora ? ` during ${moment.activeHora}` : ''
  }. Focusing on "${activeLens?.label || selectedDomainSnapshot?.label || 'my priorities'}" (${
    selectedDomainSnapshot?.state || moment.structuralState
  }), what is the wisest way to navigate this window?`;

  return (
    <section
      aria-label="Synchronised Moment Inspector"
      className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-6 space-y-5"
    >
      {/* Header + Mode Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-[#3D3830]/10">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#8B8275] tabular-nums">
            <span className="uppercase tracking-[0.12em] text-[#B8965A] font-semibold">
              Playhead Moment
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-[#3D3830] font-semibold">{moment.localDateIso}</span>
            <span aria-hidden="true">·</span>
            <span>{moment.localTimeLabel}</span>
            {moment.activeHora && (
              <>
                <span aria-hidden="true">·</span>
                <span>{moment.activeHora}</span>
              </>
            )}
          </div>
          <h3 className="text-lg sm:text-xl font-semibold text-[#3D3830]">
            {moment.plainHeadline}
          </h3>
        </div>

        {/* Plain English vs Astro Telemetry segmented toggle */}
        <div
          role="tablist"
          aria-label="Moment card detail level"
          className="inline-flex items-center rounded-xl bg-[#F1ECE3] p-1 border border-[#3D3830]/10 self-start sm:self-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'plain'}
            onClick={() => onChangeMode('plain')}
            className={`min-h-[36px] rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
              mode === 'plain'
                ? 'bg-[#4A453D] text-[#FAF7F2]'
                : 'text-[#5C5449] hover:text-[#3D3830]'
            }`}
          >
            Plain English
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'telemetry'}
            onClick={() => onChangeMode('telemetry')}
            className={`min-h-[36px] rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
              mode === 'telemetry'
                ? 'bg-[#4A453D] text-[#FAF7F2]'
                : 'text-[#5C5449] hover:text-[#3D3830]'
            }`}
          >
            {isPractitioner ? 'Astro Telemetry' : 'Cycle Details'}
          </button>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Guidance / Telemetry */}
        <div className="lg:col-span-7 space-y-4">
          {mode === 'plain' ? (
            <>
              <p className="text-sm text-[#3D3830] leading-relaxed">{moment.plainGuidance}</p>

              {moment.activeKalaWarning && (
                <div className="rounded-xl border border-[#9E4438]/25 bg-[#FAF7F2] px-3.5 py-2.5 text-xs text-[#7A3E36] flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-[#9E4438]" />
                  <span>
                    <strong className="font-semibold">{moment.activeKalaWarning}</strong> is active at
                    this hour — favour steady execution, preparation, or review over brand-new
                    commitments.
                  </span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {topTwo.map((dom) => (
                  <div
                    key={dom.domainId}
                    className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-3.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#3D3830]">{dom.label}</span>
                      <span className="text-[11px] font-medium text-[#2D6A4F]">{dom.state}</span>
                    </div>
                    <p className="text-xs text-[#5C5449] leading-relaxed">{dom.plainSummary}</p>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                <div className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] p-3">
                  <div className="text-[10px] uppercase tracking-wider text-[#8B8275]">
                    5-Level Dasha Stack
                  </div>
                  <div className="font-semibold text-[#3D3830] mt-1 tabular-nums">
                    {moment.dashaStack.md} / {moment.dashaStack.ad} / {moment.dashaStack.pd}
                  </div>
                  <div className="text-[11px] text-[#5C5449] mt-0.5">
                    SD {moment.dashaStack.sd ?? '—'} · PR {moment.dashaStack.pr ?? '—'}
                  </div>
                </div>

                <div className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] p-3">
                  <div className="text-[10px] uppercase tracking-wider text-[#8B8275]">
                    Lunar &amp; Panchang
                  </div>
                  <div className="font-semibold text-[#3D3830] mt-1">
                    Moon {moment.moonSign} (H{moment.moonHouseFromLagna})
                  </div>
                  <div className="text-[11px] text-[#5C5449] mt-0.5">
                    {moment.moonNakshatra} P{moment.moonPada} · {moment.tithiLabel}
                  </div>
                </div>

                <div className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] p-3 col-span-2 sm:col-span-1">
                  <div className="text-[10px] uppercase tracking-wider text-[#8B8275]">
                    Evidentiary Confidence
                  </div>
                  <div className="font-semibold text-[#3D3830] mt-1">{moment.confidence}</div>
                  <div className="text-[11px] text-[#5C5449] mt-0.5">
                    {moment.convergenceLabel || 'Baseline period resonance'}
                  </div>
                </div>
              </div>

              {moment.exactContacts.length > 0 && (
                <div className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] p-3 space-y-1">
                  <div className="text-[10px] uppercase tracking-wider text-[#8B8275]">
                    {isPractitioner
                      ? 'Exact Contacts & Self-Transits (TNI11)'
                      : 'Active Planetary Contacts'}
                  </div>
                  <ul className="space-y-1 text-[#3D3830]">
                    {moment.exactContacts.map((c) => (
                      <li key={c} className="tabular-nums">
                        • {c}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="text-[11px] text-[#8B8275] flex flex-wrap items-center gap-x-2 gap-y-1">
                <ShieldCheck className="h-3.5 w-3.5 text-[#2D6A4F]" />
                <span>Provenance: {intradayBundle.provenance}</span>
                <span aria-hidden="true">·</span>
                <span>compositeAuthorized: false</span>
                <span aria-hidden="true">·</span>
                <span>empiricalStatus: not_validated</span>
              </div>
            </div>
          )}
        </div>

        {/* Right: Dual-Channel Summary + Deep Inspection + Ask Council Actions */}
        <div className="lg:col-span-5 rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-4 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[#8B8275]">
                Dual-Channel Balance
              </span>
              <span className="text-xs font-semibold text-[#3D3830]">{moment.structuralState}</span>
            </div>

            <div className="space-y-2">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-[#5C5449] inline-flex items-center gap-1">
                    <Activity className="h-3 w-3 text-[#2D6A4F]" />
                    {isPractitioner ? 'Supportive Currents (T_S)' : 'Supportive Currents'}
                  </span>
                  <span className="font-semibold text-[#2D6A4F]">{moment.supportBand}</span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#3D3830]/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#2D6A4F]"
                    style={{ width: `${moment.supportBandPct}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-[#5C5449] inline-flex items-center gap-1">
                    <Activity className="h-3 w-3 text-[#9E4438]" />
                    {isPractitioner ? 'Constraining Currents (T_C)' : 'Constraining Currents'}
                  </span>
                  <span className="font-semibold text-[#9E4438]">{moment.constraintBand}</span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#3D3830]/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#9E4438]"
                    style={{ width: `${moment.constraintBandPct}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="text-[11px] text-[#8B8275] flex items-start gap-1.5 pt-1">
              <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" />
              <span>
                {isPreviewSimulation
                  ? 'Preview mode runs deterministic intraday astronomy & timeline synthesis in your browser.'
                  : 'Grounded in live backend V2 Chart Engine, K09 Chronology, and T01–T08 deterministic analysis.'}
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              onClick={() => onInspectDeepWindow(moment.localDateIso, inspectDomainK08Id)}
              className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#B8965A]/55 bg-[#FDFBF7] hover:bg-[#F1ECE3] px-4 py-2 text-xs font-semibold text-[#3D3830] transition-colors"
            >
              <Compass className="h-4 w-4 text-[#B8965A]" />
              <span>
                {isPractitioner
                  ? 'Inspect Deep Window (T06 / T07 / T08)'
                  : 'Inspect Deep Window & Prerequisites'}
              </span>
            </button>

            <Link
              to={buildAskCouncilUrl({
                profileId: profileId || undefined,
                prompt: askPrompt,
                expert: 'vedic_astrologer',
              })}
              className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#4A453D] hover:bg-[#38342E] px-4 py-2.5 text-xs font-semibold text-[#FAF7F2] transition-colors"
            >
              <span>Discuss this window with Vedic Astrologer</span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default MomentInspectorCard;
