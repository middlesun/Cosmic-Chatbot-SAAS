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
import type { YourTimeOpenTabFn } from '../yourTime/yourTimeTheme';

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
  theme?: 'default' | 'violet';
  onOpenTab?: YourTimeOpenTabFn;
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
  theme = 'default',
  onOpenTab,
}) => {
  const isViolet = theme === 'violet';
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
      className={
        isViolet
          ? 'rounded-2xl sm:rounded-3xl bg-[#171B21] text-[#FAF7F2] p-5 sm:p-6 space-y-5 shadow-[0_24px_60px_-24px_rgba(14,17,22,0.52)]'
          : 'rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-6 space-y-5'
      }
    >
      {/* Header + Mode Switcher */}
      <div
        className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b ${
          isViolet ? 'border-white/[0.08]' : 'border-[#3D3830]/10'
        }`}
      >
        <div className="space-y-1">
          <div
            className={`flex flex-wrap items-center gap-2 text-xs font-medium tabular-nums ${
              isViolet ? 'text-[#A7A094]' : 'text-[#8B8275]'
            }`}
          >
            <span className={`uppercase tracking-[0.12em] font-bold ${isViolet ? 'text-[#E0BF7A]' : 'text-[#B8965A]'}`}>
              Playhead Moment
            </span>
            <span aria-hidden="true">·</span>
            <span className={`font-semibold ${isViolet ? 'text-[#FAF7F2]' : 'text-[#3D3830]'}`}>
              {moment.localDateIso}
            </span>
            <span aria-hidden="true">·</span>
            <span>{moment.localTimeLabel}</span>
            {moment.activeHora && (
              <>
                <span aria-hidden="true">·</span>
                <span>{moment.activeHora}</span>
              </>
            )}
          </div>
          <h3 className={`text-lg sm:text-xl font-bold ${isViolet ? 'text-[#FAF7F2]' : 'text-[#3D3830]'}`}>
            {moment.plainHeadline}
          </h3>
        </div>

        {/* Plain English vs Astro Telemetry segmented toggle */}
        <div
          role="tablist"
          aria-label="Moment card detail level"
          className={`inline-flex items-center rounded-xl p-1 self-start sm:self-auto ${
            isViolet ? 'bg-[#101318]' : 'bg-[#F1ECE3] border border-[#3D3830]/10'
          }`}
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'plain'}
            onClick={() => onChangeMode('plain')}
            className={`min-h-[36px] rounded-lg px-3 py-1 text-xs font-bold transition-colors cursor-pointer ${
              mode === 'plain'
                ? isViolet
                  ? 'bg-[#E0BF7A] text-[#171224]'
                  : 'bg-[#4A453D] text-[#FAF7F2]'
                : isViolet
                ? 'text-[#D9D2C5] hover:text-[#FAF7F2]'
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
            className={`min-h-[36px] rounded-lg px-3 py-1 text-xs font-bold transition-colors cursor-pointer ${
              mode === 'telemetry'
                ? isViolet
                  ? 'bg-[#E0BF7A] text-[#171224]'
                  : 'bg-[#4A453D] text-[#FAF7F2]'
                : isViolet
                ? 'text-[#D9D2C5] hover:text-[#FAF7F2]'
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
              <p className={`text-sm leading-relaxed ${isViolet ? 'text-[#F2EBDD]' : 'text-[#3D3830]'}`}>
                {moment.plainGuidance}
              </p>

              {moment.activeKalaWarning && (
                <div
                  className={`rounded-xl px-3.5 py-2.5 text-xs flex items-start gap-2 ${
                    isViolet
                      ? 'bg-[#5A2126]/35 text-[#FCA5A5]'
                      : 'border border-[#9E4438]/25 bg-[#FAF7F2] text-[#7A3E36]'
                  }`}
                >
                  <AlertTriangle className={`h-4 w-4 shrink-0 mt-0.5 ${isViolet ? 'text-[#FCA5A5]' : 'text-[#9E4438]'}`} />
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
                    className={`rounded-2xl p-3.5 space-y-1.5 ${
                      isViolet ? 'bg-[#14181E]' : 'border border-[#3D3830]/10 bg-[#FAF7F2]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-xs font-bold ${isViolet ? 'text-[#FAF7F2]' : 'text-[#3D3830]'}`}>
                        {dom.label}
                      </span>
                      <span className={`text-[11px] font-semibold ${isViolet ? 'text-[#6EE7B7]' : 'text-[#2D6A4F]'}`}>
                        {dom.state}
                      </span>
                    </div>
                    <p className={`text-xs leading-relaxed ${isViolet ? 'text-[#D9D2C5]' : 'text-[#5C5449]'}`}>
                      {dom.plainSummary}
                    </p>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                <div className={`rounded-xl p-3 ${isViolet ? 'bg-[#12151B]' : 'border border-[#3D3830]/10 bg-[#FAF7F2]'}`}>
                  <div className={`text-[10px] uppercase tracking-wider ${isViolet ? 'text-[#A7A094]' : 'text-[#8B8275]'}`}>
                    5-Level Dasha Stack
                  </div>
                  <div className={`font-semibold mt-1 tabular-nums ${isViolet ? 'text-[#FAF7F2]' : 'text-[#3D3830]'}`}>
                    {moment.dashaStack.md} / {moment.dashaStack.ad} / {moment.dashaStack.pd}
                  </div>
                  <div className={`text-[11px] mt-0.5 ${isViolet ? 'text-[#D9D2C5]' : 'text-[#5C5449]'}`}>
                    SD {moment.dashaStack.sd ?? '—'} · PR {moment.dashaStack.pr ?? '—'}
                  </div>
                </div>

                <div className={`rounded-xl p-3 ${isViolet ? 'bg-[#12151B]' : 'border border-[#3D3830]/10 bg-[#FAF7F2]'}`}>
                  <div className={`text-[10px] uppercase tracking-wider ${isViolet ? 'text-[#A7A094]' : 'text-[#8B8275]'}`}>
                    Lunar &amp; Panchang
                  </div>
                  <div className={`font-semibold mt-1 ${isViolet ? 'text-[#FAF7F2]' : 'text-[#3D3830]'}`}>
                    Moon {moment.moonSign} (H{moment.moonHouseFromLagna})
                  </div>
                  <div className={`text-[11px] mt-0.5 ${isViolet ? 'text-[#D9D2C5]' : 'text-[#5C5449]'}`}>
                    {moment.moonNakshatra} P{moment.moonPada} · {moment.tithiLabel}
                  </div>
                </div>

                <div className={`rounded-xl p-3 col-span-2 sm:col-span-1 ${isViolet ? 'bg-[#12151B]' : 'border border-[#3D3830]/10 bg-[#FAF7F2]'}`}>
                  <div className={`text-[10px] uppercase tracking-wider ${isViolet ? 'text-[#A7A094]' : 'text-[#8B8275]'}`}>
                    Evidentiary Confidence
                  </div>
                  <div className={`font-semibold mt-1 ${isViolet ? 'text-[#FAF7F2]' : 'text-[#3D3830]'}`}>
                    {moment.confidence}
                  </div>
                  <div className={`text-[11px] mt-0.5 ${isViolet ? 'text-[#D9D2C5]' : 'text-[#5C5449]'}`}>
                    {moment.convergenceLabel || 'Baseline period resonance'}
                  </div>
                </div>
              </div>

              {moment.exactContacts.length > 0 && (
                <div className={`rounded-xl p-3 space-y-1 ${isViolet ? 'bg-[#12151B]' : 'border border-[#3D3830]/10 bg-[#FAF7F2]'}`}>
                  <div className={`text-[10px] uppercase tracking-wider ${isViolet ? 'text-[#A7A094]' : 'text-[#8B8275]'}`}>
                    {isPractitioner
                      ? 'Exact Contacts & Self-Transits (TNI11)'
                      : 'Active Planetary Contacts'}
                  </div>
                  <ul className={`space-y-1 ${isViolet ? 'text-[#F2EBDD]' : 'text-[#3D3830]'}`}>
                    {moment.exactContacts.map((c) => (
                      <li key={c} className="tabular-nums">
                        • {c}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className={`text-[11px] flex flex-wrap items-center gap-x-2 gap-y-1 ${isViolet ? 'text-[#A7A094]' : 'text-[#8B8275]'}`}>
                <ShieldCheck className={`h-3.5 w-3.5 ${isViolet ? 'text-[#6EE7B7]' : 'text-[#2D6A4F]'}`} />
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
        <div
          className={`lg:col-span-5 rounded-2xl p-4 flex flex-col justify-between gap-4 ${
            isViolet ? 'bg-[#14181E]' : 'border border-[#3D3830]/10 bg-[#FAF7F2]'
          }`}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className={`text-xs font-bold uppercase tracking-[0.12em] ${isViolet ? 'text-[#D9D2C5]' : 'text-[#8B8275]'}`}>
                Dual-Channel Balance
              </span>
              <span className={`text-xs font-semibold ${isViolet ? 'text-[#FBE4B4]' : 'text-[#3D3830]'}`}>
                {moment.structuralState}
              </span>
            </div>

            <div className="space-y-2">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className={`inline-flex items-center gap-1 ${isViolet ? 'text-[#D9D2C5]' : 'text-[#5C5449]'}`}>
                    <Activity className={`h-3 w-3 ${isViolet ? 'text-[#6EE7B7]' : 'text-[#2D6A4F]'}`} />
                    {isPractitioner ? 'Supportive Currents (T_S)' : 'Supportive Currents'}
                  </span>
                  <span className={`font-semibold ${isViolet ? 'text-[#6EE7B7]' : 'text-[#2D6A4F]'}`}>
                    {moment.supportBand}
                  </span>
                </div>
                <div className={`h-2 w-full rounded-full overflow-hidden ${isViolet ? 'bg-white/[0.08]' : 'bg-[#3D3830]/10'}`}>
                  <div
                    className={`h-full rounded-full ${isViolet ? 'bg-[#6EE7B7]' : 'bg-[#2D6A4F]'}`}
                    style={{ width: `${moment.supportBandPct}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className={`inline-flex items-center gap-1 ${isViolet ? 'text-[#D9D2C5]' : 'text-[#5C5449]'}`}>
                    <Activity className={`h-3 w-3 ${isViolet ? 'text-[#FCA5A5]' : 'text-[#9E4438]'}`} />
                    {isPractitioner ? 'Constraining Currents (T_C)' : 'Constraining Currents'}
                  </span>
                  <span className={`font-semibold ${isViolet ? 'text-[#FCA5A5]' : 'text-[#9E4438]'}`}>
                    {moment.constraintBand}
                  </span>
                </div>
                <div className={`h-2 w-full rounded-full overflow-hidden ${isViolet ? 'bg-white/[0.08]' : 'bg-[#3D3830]/10'}`}>
                  <div
                    className={`h-full rounded-full ${isViolet ? 'bg-[#FCA5A5]' : 'bg-[#9E4438]'}`}
                    style={{ width: `${moment.constraintBandPct}%` }}
                  />
                </div>
              </div>
            </div>

            <div className={`text-[11px] flex items-start gap-1.5 pt-1 ${isViolet ? 'text-[#A7A094]' : 'text-[#8B8275]'}`}>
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
              className={`min-h-[44px] w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-colors cursor-pointer ${
                isViolet
                  ? 'bg-[#12151B] hover:bg-[#231B38] border border-[#E0BF7A]/35 text-[#FBE4B4]'
                  : 'border border-[#B8965A]/55 bg-[#FDFBF7] hover:bg-[#F1ECE3] text-[#3D3830]'
              }`}
            >
              <Compass className={`h-4 w-4 ${isViolet ? 'text-[#E0BF7A]' : 'text-[#B8965A]'}`} />
              <span>
                {isPractitioner
                  ? 'Inspect Deep Window (T06 / T07 / T08)'
                  : 'Inspect Deep Window & Prerequisites'}
              </span>
            </button>

            {onOpenTab && (
              <button
                type="button"
                onClick={() =>
                  onOpenTab('transits', { targetDateIso: moment.localDateIso, source: 'today' })
                }
                className={`min-h-[40px] w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-colors cursor-pointer ${
                  isViolet
                    ? 'bg-[#12151B] hover:bg-[#231B38] text-[#D9D2C5] hover:text-[#FAF7F2]'
                    : 'bg-[#F1ECE3] hover:bg-[#E7E0D4] text-[#3D3830]'
                }`}
              >
                <span>Inspect this date in Transits →</span>
              </button>
            )}

            <Link
              to={buildAskCouncilUrl({
                profileId: profileId || undefined,
                prompt: askPrompt,
                expert: 'vedic_astrologer',
              })}
              className={`min-h-[44px] w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-colors ${
                isViolet
                  ? 'bg-gradient-to-b from-[#E0BF7A] to-[#BC954E] text-[#171224] shadow-[inset_0_1px_0_rgba(255,250,235,0.55)] hover:brightness-105'
                  : 'bg-[#4A453D] hover:bg-[#38342E] text-[#FAF7F2]'
              }`}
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
