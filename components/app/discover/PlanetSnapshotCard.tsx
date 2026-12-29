import React, { useEffect, useMemo, useRef } from 'react';
import { ArrowUpRight, MessageSquare, X } from 'lucide-react';
import {
  DISCOVER_PLANET_ORDER,
  buildAskCouncilPlanetPrompt,
  findMatchingPlanetTopicSlug,
  resolvePlanetSnapshotSubjectMatch,
  type KnowledgeDiscoverPlanetName,
  type KnowledgeDiscoverPlanetProfile,
  type KnowledgeSeekerTopicChip,
  type PlanetSnapshotCrossLinkKind,
} from './discoverTypes';
import {
  WhatItMeansBlock,
  getEditorialActionButtonClass,
  getEditorialActionIconClass,
  type WhatItMeansContextValue,
} from '../WhatItMeansBlock';
import {
  formatWhatItMeansCostLabel,
  makeSubjectLookupKey,
} from '../../../lib/subjectInterpretationKey';

export const SNAPSHOT_PLANET_GLYPHS: Record<KnowledgeDiscoverPlanetName, string> = {
  Sun: '☉',
  Moon: '☽',
  Mars: '♂\uFE0E',
  Mercury: '☿',
  Jupiter: '♃',
  Venus: '♀\uFE0E',
  Saturn: '♄',
  Rahu: '☊',
  Ketu: '☋',
};

function getConditionSemanticTone(label: string): 'supportive' | 'cautionary' | 'neutral' {
  const lower = label.toLowerCase();
  if (
    lower.includes('exalt') ||
    lower.includes('own sign') ||
    lower.includes('swakshetra') ||
    lower.includes('vargottama') ||
    lower.includes('pushkara') ||
    lower.includes('neecha bhanga') ||
    lower.includes('yogakaraka') ||
    lower.includes('functional benefic')
  ) {
    return 'supportive';
  }
  if (
    lower.includes('debilit') ||
    lower.includes('combust') ||
    lower.includes('gandanta') ||
    lower.includes('mrityu') ||
    lower.includes('yuddha') ||
    lower.includes('functional malefic') ||
    lower.includes('maraka') ||
    lower.includes('badhaka') ||
    lower.includes('enemy')
  ) {
    return 'cautionary';
  }
  return 'neutral';
}

interface PlanetSnapshotCardProps {
  planetProfiles: KnowledgeDiscoverPlanetProfile[];
  selectedPlanet: KnowledgeDiscoverPlanetName;
  isPlanetFilterActive: boolean;
  filteredTopicCount: number;
  onSelectPlanet: (planet: KnowledgeDiscoverPlanetName) => void;
  onClearPlanetFilter: () => void;
  onAskCouncil: (prompt: string) => void;
  onSelectTopic: (topicSlug: string) => void;
  planetsTopics: KnowledgeSeekerTopicChip[];
  allChartTopics: KnowledgeSeekerTopicChip[];
  interpretationContext?: WhatItMeansContextValue;
  hidePlanetSelector?: boolean;
}

const PlanetSnapshotCard: React.FC<PlanetSnapshotCardProps> = ({
  planetProfiles,
  selectedPlanet,
  isPlanetFilterActive,
  filteredTopicCount,
  onSelectPlanet,
  onClearPlanetFilter,
  onAskCouncil,
  onSelectTopic,
  planetsTopics,
  allChartTopics,
  interpretationContext,
  hidePlanetSelector = false,
}) => {
  const planetStripRef = useRef<HTMLDivElement | null>(null);

  const profileMap = useMemo(() => {
    const map = new Map<KnowledgeDiscoverPlanetName, KnowledgeDiscoverPlanetProfile>();
    for (const p of planetProfiles) {
      map.set(p.planet, p);
    }
    return map;
  }, [planetProfiles]);

  const activeProfile =
    profileMap.get(selectedPlanet) || profileMap.get('Sun') || planetProfiles[0] || null;

  // Deduplicate candidate topics prioritizing unfiltered 'planets' topics first, then all chart topics
  const candidateTopics = useMemo(() => {
    const seen = new Set<string>();
    const out: KnowledgeSeekerTopicChip[] = [];
    for (const t of planetsTopics) {
      if (!seen.has(t.slug)) {
        seen.add(t.slug);
        out.push(t);
      }
    }
    for (const t of allChartTopics) {
      if (!seen.has(t.slug)) {
        seen.add(t.slug);
        out.push(t);
      }
    }
    return out;
  }, [allChartTopics, planetsTopics]);

  // Smoothly keep the active planet button centered inside its horizontal strip on mobile
  useEffect(() => {
    const container = planetStripRef.current;
    if (!container) return;
    const raf = window.requestAnimationFrame(() => {
      const activeBtn = container.querySelector<HTMLElement>('[data-planet-active="true"]');
      if (!activeBtn) return;
      const containerRect = container.getBoundingClientRect();
      const btnRect = activeBtn.getBoundingClientRect();
      const desiredLeft =
        btnRect.left -
        containerRect.left +
        container.scrollLeft -
        (container.clientWidth - btnRect.width) / 2;
      const maxScroll = Math.max(0, container.scrollWidth - container.clientWidth);
      const clampedLeft = Math.max(0, Math.min(maxScroll, desiredLeft));
      if (Math.abs(clampedLeft - container.scrollLeft) > 4) {
        container.scrollTo({ left: clampedLeft, behavior: 'smooth' });
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [selectedPlanet]);

  if (!activeProfile) return null;

  const resolveCrossLink = (label: string, kind: PlanetSnapshotCrossLinkKind): string | null =>
    findMatchingPlanetTopicSlug(label, kind, activeProfile.planet, candidateTopics);

  const nakshatraSlug = resolveCrossLink(activeProfile.nakshatra, 'nakshatra');
  const dignitySlug = resolveCrossLink(activeProfile.dignity, 'dignity');
  const dignityTone = getConditionSemanticTone(activeProfile.dignity);
  const timingActive = activeProfile.timing.status !== 'Upcoming / Inactive';
  const hasAnyAspect =
    activeProfile.aspects.housesAspected.length > 0 ||
    activeProfile.aspects.planetsAspected.length > 0 ||
    activeProfile.aspects.aspectedBy.length > 0;

  const showWhatItMeans = Boolean(interpretationContext?.isVisible);
  const d1Match = resolvePlanetSnapshotSubjectMatch(activeProfile, { variant: 'd1' });
  const d9Match = resolvePlanetSnapshotSubjectMatch(activeProfile, { variant: 'd1_d9' });
  const costLabel = interpretationContext
    ? formatWhatItMeansCostLabel({
        policy: interpretationContext.policy,
        isPreviewMode: interpretationContext.isPreviewMode,
      })
    : null;
  const d1LookupKey = d1Match.matched
    ? makeSubjectLookupKey({
        canonicalSubjectKey: d1Match.canonicalSubjectKey,
        scope: 'natal',
        temporalIntervalKey: 'natal',
      })
    : null;
  const d9LookupKey = d9Match.matched
    ? makeSubjectLookupKey({
        canonicalSubjectKey: d9Match.canonicalSubjectKey,
        scope: 'natal',
        temporalIntervalKey: 'natal',
      })
    : null;

  const askCouncilPrompt = buildAskCouncilPlanetPrompt(activeProfile);
  const askCouncilBtn = (
    <button
      type="button"
      onClick={() => onAskCouncil(askCouncilPrompt)}
      className={getEditorialActionButtonClass({ role: 'council', compact: true })}
    >
      <MessageSquare
        className={getEditorialActionIconClass({ role: 'council' })}
        aria-hidden="true"
      />
      <span>Ask Council about {activeProfile.planet}</span>
    </button>
  );

  return (
    <section
      aria-label={`${activeProfile.planet} Intelligence Snapshot`}
      className="rounded-2xl bg-[#FDFBF7] border border-[#3D3830]/12 shadow-xs p-4 sm:p-5 space-y-4 min-w-0 overflow-hidden"
    >
      {/* 9-Planet Quick Selector Strip (hidden when hoisted above topic chips on Discover page) */}
      {!hidePlanetSelector && (
      <div className="space-y-2 min-w-0">
        <div
          ref={planetStripRef}
          role="group"
          aria-label="Select a planet to inspect and filter"
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 min-w-0"
        >
          {DISCOVER_PLANET_ORDER.map((planet) => {
            const exists = profileMap.has(planet);
            if (!exists) return null;
            const isSelected = activeProfile.planet === planet;
            return (
              <button
                key={planet}
                type="button"
                data-planet-active={isSelected ? 'true' : undefined}
                aria-pressed={isSelected}
                onClick={() => onSelectPlanet(planet)}
                className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B8965A] ${
                  isSelected
                    ? 'bg-[#7A634C] text-[#FAF7F2] shadow-2xs'
                    : 'bg-[#F1ECE3]/85 text-[#5C5449] border border-[#3D3830]/10 hover:bg-[#EAE3D7] hover:text-[#3D3830]'
                }`}
              >
                <span aria-hidden="true" className="text-[13px] leading-none">
                  {SNAPSHOT_PLANET_GLYPHS[planet]}
                </span>
                <span>{planet}</span>
              </button>
            );
          })}
        </div>

        {/* Filter Scope Indicator & All Planet Topics Reset */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          {isPlanetFilterActive ? (
            <>
              <p className="text-xs text-[#5C5449]">
                Filtering Planets topics for{' '}
                <strong className="font-semibold text-[#3D3830]">{activeProfile.planet}</strong>{' '}
                <span className="font-mono tabular-nums text-[#8B8275]">
                  ({filteredTopicCount} {filteredTopicCount === 1 ? 'topic' : 'topics'})
                </span>
              </p>
              <button
                type="button"
                onClick={onClearPlanetFilter}
                className="min-h-[34px] inline-flex items-center gap-1.5 rounded-xl border border-[#7A634C]/35 bg-[#FAF7F2] hover:bg-[#F1ECE3] px-3 py-1 text-xs font-semibold text-[#3D3830] transition-colors cursor-pointer whitespace-nowrap"
              >
                <X className="h-3.5 w-3.5 text-[#7A634C]" />
                <span>All Planet Topics</span>
              </button>
            </>
          ) : (
            <>
              <p className="text-xs text-[#8B8275]">
                Showing all 9 planets below · Tap a planet above to filter videos
              </p>
              <button
                type="button"
                onClick={() => onSelectPlanet(activeProfile.planet)}
                className="min-h-[32px] inline-flex items-center gap-1 rounded-xl border border-[#3D3830]/12 bg-[#FAF7F2] hover:bg-[#F1ECE3] px-2.5 py-1 text-[11px] font-semibold text-[#5C5449] hover:text-[#3D3830] transition-colors cursor-pointer whitespace-nowrap"
              >
                Filter to {activeProfile.planet}
              </button>
            </>
          )}
        </div>
      </div>
      )}

      {/* Snapshot Top Header + compact right-aligned What it means / Ask Council CTAs */}
      <div
        className={`${
          hidePlanetSelector ? '' : 'pt-2 border-t border-[#3D3830]/10 '
        }min-w-0`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-4 min-w-0">
          <div className="flex items-center gap-3 min-w-0">
            <span
              aria-hidden="true"
              className="h-10 w-10 rounded-xl bg-[#EAE3D7]/80 border border-[#3D3830]/10 flex items-center justify-center text-lg font-medium text-[#3D3830] shrink-0 select-none"
            >
              {SNAPSHOT_PLANET_GLYPHS[activeProfile.planet]}
            </span>
            <div className="min-w-0">
              <h2 className="font-cc-display text-lg sm:text-xl font-bold text-[#3D3830] leading-tight truncate">
                {activeProfile.planet} Intelligence Snapshot
              </h2>
              <p className="mt-0.5 text-xs text-[#5C5449] truncate">
                {activeProfile.sign} · {activeProfile.house} · {activeProfile.dignity}
              </p>
            </div>
          </div>

          <div className="shrink-0 min-w-0 sm:flex sm:justify-end">
            {showWhatItMeans && d1Match.matched && interpretationContext ? (
              <WhatItMeansBlock
                profileId={interpretationContext.profileId}
                chartVersion={interpretationContext.chartVersion}
                conventionsHash={interpretationContext.conventionsHash}
                canonicalSubjectKey={d1Match.canonicalSubjectKey}
                scope="natal"
                temporalIntervalKey="natal"
                subjectLabel={d1Match.subjectLabel}
                subjectSummary={d1Match.subjectSummary}
                themeVariant="learning"
                compact
                presentation="sheet"
                showTeaser={false}
                sheetEyebrow="Planet Intelligence"
                onAskCouncil={() => onAskCouncil(askCouncilPrompt)}
                askCouncilLabel={`Ask Council about ${activeProfile.planet}`}
                creditCostLabel={costLabel}
                creditCost={interpretationContext.policy?.creditCost ?? null}
                isAdminTestRun={Boolean(interpretationContext.policy?.isAdminTestRun)}
                isPreviewMode={interpretationContext.isPreviewMode}
                initialStatus={
                  d1LookupKey ? interpretationContext.itemsByKey[d1LookupKey] || null : null
                }
                onStatusChange={interpretationContext.onStatusChange}
                actionsClassName="flex flex-wrap items-center gap-1.5 sm:justify-end min-w-0"
                trailingAction={askCouncilBtn}
              />
            ) : (
              <div className="flex flex-wrap items-center gap-1.5 sm:justify-end">
                {askCouncilBtn}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 14-Row Deterministic Planet Intelligence Grid */}
      <dl className="grid grid-cols-2 gap-2 sm:gap-3 min-w-0">
        {/* 1. Sign */}
        <div className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2]/60 px-2.5 py-2 sm:px-3 sm:py-2.5 min-w-0">
          <dt className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8B8275]">
            Sign
          </dt>
          <dd className="mt-1 text-[13px] font-medium text-[#3D3830] leading-snug break-words">
            {activeProfile.sign}
          </dd>
        </div>

        {/* 2. House */}
        <div className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2]/60 px-2.5 py-2 sm:px-3 sm:py-2.5 min-w-0">
          <dt className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8B8275]">
            House
          </dt>
          <dd className="mt-1 text-[13px] font-medium text-[#3D3830] leading-snug break-words">
            {activeProfile.house}
          </dd>
        </div>

        {/* 3. Nakshatra */}
        <div className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2]/60 px-2.5 py-2 sm:px-3 sm:py-2.5 min-w-0">
          <dt className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8B8275]">
            Nakshatra
          </dt>
          <dd className="mt-1 text-[13px] font-medium text-[#3D3830] leading-snug break-words">
            {nakshatraSlug ? (
              <button
                type="button"
                onClick={() => onSelectTopic(nakshatraSlug)}
                title={`View ${activeProfile.planet} in ${activeProfile.nakshatra} videos`}
                className="inline-flex items-center gap-1 text-left font-semibold text-[#7A634C] hover:text-[#3D3830] underline decoration-[#7A634C]/40 underline-offset-2 cursor-pointer break-words"
              >
                <span>{activeProfile.nakshatra}</span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
              </button>
            ) : (
              activeProfile.nakshatra
            )}
          </dd>
        </div>

        {/* 4. Pada */}
        <div className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2]/60 px-2.5 py-2 sm:px-3 sm:py-2.5 min-w-0">
          <dt className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8B8275]">
            Pada
          </dt>
          <dd className="mt-1 text-[13px] font-medium text-[#3D3830] leading-snug break-words">
            {activeProfile.pada}
          </dd>
        </div>

        {/* 5. Dignity */}
        <div className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2]/60 px-2.5 py-2 sm:px-3 sm:py-2.5 min-w-0">
          <dt className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8B8275]">
            Dignity
          </dt>
          <dd className="mt-1 text-[13px] font-medium leading-snug break-words">
            {dignitySlug ? (
              <button
                type="button"
                onClick={() => onSelectTopic(dignitySlug)}
                title={`View videos on ${activeProfile.planet} ${activeProfile.dignity}`}
                className={`inline-flex items-center gap-1 text-left font-semibold underline underline-offset-2 cursor-pointer break-words ${
                  dignityTone === 'supportive'
                    ? 'text-[#2D6A4F] decoration-[#2D6A4F]/40 hover:opacity-85'
                    : dignityTone === 'cautionary'
                    ? 'text-[#7A3E36] decoration-[#7A3E36]/40 hover:opacity-85'
                    : 'text-[#7A634C] decoration-[#7A634C]/40 hover:text-[#3D3830]'
                }`}
              >
                <span>{activeProfile.dignity}</span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
              </button>
            ) : (
              <span
                className={
                  dignityTone === 'supportive'
                    ? 'text-[#2D6A4F] font-semibold'
                    : dignityTone === 'cautionary'
                    ? 'text-[#7A3E36] font-semibold'
                    : 'text-[#3D3830]'
                }
              >
                {activeProfile.dignity}
              </span>
            )}
          </dd>
        </div>

        {/* 6. Special Conditions */}
        <div className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2]/60 px-2.5 py-2 sm:px-3 sm:py-2.5 min-w-0">
          <dt className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8B8275]">
            Special Conditions
          </dt>
          <dd className="mt-1 text-[13px] leading-snug min-w-0">
            {activeProfile.specialConditions.length === 0 ? (
              <span className="text-[#8B8275]">None</span>
            ) : (
              <div className="flex flex-wrap items-center gap-1.5">
                {activeProfile.specialConditions.map((cond) => {
                  const tone = getConditionSemanticTone(cond);
                  const matchedSlug = resolveCrossLink(cond, 'condition');
                  const toneClasses =
                    tone === 'supportive'
                      ? 'bg-[#2D6A4F]/10 text-[#2D6A4F] border-[#2D6A4F]/25'
                      : tone === 'cautionary'
                      ? 'bg-[#7A3E36]/10 text-[#7A3E36] border-[#7A3E36]/25'
                      : 'bg-[#EAE3D7]/70 text-[#3D3830] border-[#3D3830]/15';

                  return matchedSlug ? (
                    <button
                      key={cond}
                      type="button"
                      onClick={() => onSelectTopic(matchedSlug)}
                      title={`View videos for ${cond}`}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-xs font-semibold transition-opacity hover:opacity-80 cursor-pointer text-left break-words ${toneClasses}`}
                    >
                      <span>{cond}</span>
                      <ArrowUpRight className="h-3 w-3 shrink-0" />
                    </button>
                  ) : (
                    <span
                      key={cond}
                      className={`inline-flex items-center rounded-lg border px-2 py-0.5 text-xs font-medium break-words ${toneClasses}`}
                    >
                      {cond}
                    </span>
                  );
                })}
              </div>
            )}
          </dd>
        </div>

        {/* 7. Functional & Lordship */}
        <div className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2]/60 px-2.5 py-2 sm:px-3 sm:py-2.5 min-w-0">
          <dt className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8B8275]">
            Functional &amp; Lordship
          </dt>
          <dd className="mt-1 text-[13px] font-medium text-[#3D3830] leading-snug break-words">
            {activeProfile.functionalLordship.length === 0 ? (
              <span className="text-[#8B8275] font-normal">None</span>
            ) : (
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                {activeProfile.functionalLordship.map((role, idx) => {
                  const tone = getConditionSemanticTone(role);
                  return (
                    <span
                      key={`${role}-${idx}`}
                      className={
                        tone === 'supportive'
                          ? 'text-[#2D6A4F] font-semibold'
                          : tone === 'cautionary'
                          ? 'text-[#7A3E36] font-semibold'
                          : 'text-[#3D3830]'
                      }
                    >
                      {idx > 0 && <span className="text-[#8B8275] mr-2">·</span>}
                      {role}
                    </span>
                  );
                })}
              </div>
            )}
          </dd>
        </div>

        {/* 8. Conjunctions */}
        <div className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2]/60 px-2.5 py-2 sm:px-3 sm:py-2.5 min-w-0">
          <dt className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8B8275]">
            Conjunctions
          </dt>
          <dd className="mt-1 text-[13px] leading-snug min-w-0">
            {activeProfile.conjunctions.length === 0 ? (
              <span className="text-[#8B8275]">None</span>
            ) : (
              <div className="flex flex-wrap items-center gap-1.5">
                {activeProfile.conjunctions.map((partner) => {
                  const matchedSlug = resolveCrossLink(partner, 'conjunction');
                  const glyph =
                    SNAPSHOT_PLANET_GLYPHS[partner as KnowledgeDiscoverPlanetName] || '';
                  return matchedSlug ? (
                    <button
                      key={partner}
                      type="button"
                      onClick={() => onSelectTopic(matchedSlug)}
                      title={`View ${activeProfile.planet} + ${partner} Conjunction videos`}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#7A634C]/30 bg-[#FDFBF7] hover:bg-[#F1ECE3] px-2 py-0.5 text-xs font-semibold text-[#7A634C] hover:text-[#3D3830] transition-colors cursor-pointer"
                    >
                      {glyph && <span aria-hidden="true">{glyph}</span>}
                      <span>with {partner}</span>
                      <ArrowUpRight className="h-3 w-3 shrink-0" />
                    </button>
                  ) : (
                    <span
                      key={partner}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#3D3830]/12 bg-[#EAE3D7]/55 px-2 py-0.5 text-xs font-medium text-[#3D3830]"
                    >
                      {glyph && <span aria-hidden="true">{glyph}</span>}
                      <span>with {partner}</span>
                    </span>
                  );
                })}
              </div>
            )}
          </dd>
        </div>

        {/* 9. Aspects (Drishti) */}
        <div
          className={`rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2]/60 px-2.5 py-2 sm:px-3 sm:py-2.5 min-w-0 ${
            hasAnyAspect ? 'col-span-2 sm:col-span-1' : ''
          }`}
        >
          <dt className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8B8275]">
            Aspects (Drishti)
          </dt>
          <dd className="mt-1 text-xs text-[#3D3830] leading-relaxed space-y-0.5 break-words">
            {!hasAnyAspect ? (
              <span className="text-[13px] text-[#8B8275]">None</span>
            ) : (
              <>
                {activeProfile.aspects.housesAspected.length > 0 && (
                  <div>
                    <span className="text-[#8B8275] font-medium">Aspects houses: </span>
                    <span className="font-medium text-[#3D3830]">
                      {activeProfile.aspects.housesAspected.join(', ')}
                    </span>
                  </div>
                )}
                {activeProfile.aspects.planetsAspected.length > 0 && (
                  <div>
                    <span className="text-[#8B8275] font-medium">Aspects planets: </span>
                    <span className="font-medium text-[#3D3830]">
                      {activeProfile.aspects.planetsAspected.join(', ')}
                    </span>
                  </div>
                )}
                {activeProfile.aspects.aspectedBy.length > 0 && (
                  <div>
                    <span className="text-[#8B8275] font-medium">Aspected by: </span>
                    <span className="font-medium text-[#3D3830]">
                      {activeProfile.aspects.aspectedBy.join(', ')}
                    </span>
                  </div>
                )}
              </>
            )}
          </dd>
        </div>

        {/* 10. Classical Yogas */}
        <div
          className={`rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2]/60 px-2.5 py-2 sm:px-3 sm:py-2.5 min-w-0 ${
            activeProfile.classicalYogas.length > 0 ? 'col-span-2 sm:col-span-1' : ''
          }`}
        >
          <dt className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8B8275]">
            Classical Yogas
          </dt>
          <dd className="mt-1 text-xs leading-relaxed min-w-0">
            {activeProfile.classicalYogas.length === 0 ? (
              <span className="text-[13px] text-[#8B8275]">None detected</span>
            ) : (
              <ul className="space-y-1.5 min-w-0">
                {activeProfile.classicalYogas.map((yoga, idx) => {
                  const matchedSlug = resolveCrossLink(yoga, 'yoga');
                  return (
                    <li key={`${yoga}-${idx}`} className="min-w-0">
                      {matchedSlug ? (
                        <button
                          type="button"
                          onClick={() => onSelectTopic(matchedSlug)}
                          title="View videos for this Yoga"
                          className="text-left font-medium text-[#2D6A4F] hover:text-[#1E4D38] underline decoration-[#2D6A4F]/40 underline-offset-2 cursor-pointer break-words whitespace-normal inline-flex items-baseline gap-1"
                        >
                          <span>{yoga}</span>
                          <ArrowUpRight className="h-3 w-3 shrink-0 translate-y-[1px]" />
                        </button>
                      ) : (
                        <span className="font-medium text-[#3D3830] break-words">{yoga}</span>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </dd>
        </div>

        {/* 11. Doshas */}
        <div
          className={`rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2]/60 px-2.5 py-2 sm:px-3 sm:py-2.5 min-w-0 ${
            activeProfile.doshas.length > 0 ? 'col-span-2 sm:col-span-1' : ''
          }`}
        >
          <dt className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8B8275]">
            Doshas
          </dt>
          <dd className="mt-1 text-xs leading-relaxed min-w-0">
            {activeProfile.doshas.length === 0 ? (
              <span className="text-[13px] text-[#8B8275]">None detected</span>
            ) : (
              <ul className="space-y-1.5 min-w-0">
                {activeProfile.doshas.map((dosha, idx) => {
                  const matchedSlug = resolveCrossLink(dosha, 'dosha');
                  return (
                    <li key={`${dosha}-${idx}`} className="min-w-0">
                      {matchedSlug ? (
                        <button
                          type="button"
                          onClick={() => onSelectTopic(matchedSlug)}
                          title="View videos for this Dosha"
                          className="text-left font-medium text-[#7A3E36] hover:opacity-80 underline decoration-[#7A3E36]/40 underline-offset-2 cursor-pointer break-words whitespace-normal inline-flex items-baseline gap-1"
                        >
                          <span>{dosha}</span>
                          <ArrowUpRight className="h-3 w-3 shrink-0 translate-y-[1px]" />
                        </button>
                      ) : (
                        <span className="font-medium text-[#7A3E36] break-words">{dosha}</span>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </dd>
        </div>

        {/* 12. Jaimini Karakas */}
        <div className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2]/60 px-2.5 py-2 sm:px-3 sm:py-2.5 min-w-0">
          <dt className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8B8275]">
            Jaimini Karakas
          </dt>
          <dd className="mt-1 text-[13px] leading-snug min-w-0">
            {activeProfile.jaiminiKarakas.length === 0 ? (
              <span className="text-[#8B8275]">None</span>
            ) : (
              <div className="flex flex-wrap items-center gap-1.5">
                {activeProfile.jaiminiKarakas.map((karaka) => {
                  const matchedSlug = resolveCrossLink(karaka, 'karaka');
                  return matchedSlug ? (
                    <button
                      key={karaka}
                      type="button"
                      onClick={() => onSelectTopic(matchedSlug)}
                      title={`View ${karaka} videos`}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#7A634C]/30 bg-[#FDFBF7] hover:bg-[#F1ECE3] px-2 py-0.5 text-xs font-semibold text-[#7A634C] hover:text-[#3D3830] transition-colors cursor-pointer text-left break-words"
                    >
                      <span>{karaka}</span>
                      <ArrowUpRight className="h-3 w-3 shrink-0" />
                    </button>
                  ) : (
                    <span
                      key={karaka}
                      className="font-medium text-[#3D3830] break-words"
                    >
                      {karaka}
                    </span>
                  );
                })}
              </div>
            )}
          </dd>
        </div>

        {/* 13. Divisional (D9 / D10) */}
        <div
          className={`rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2]/60 px-2.5 py-2 sm:px-3 sm:py-2.5 min-w-0 ${
            showWhatItMeans && d9Match.matched && interpretationContext
              ? 'col-span-2 sm:col-span-1'
              : ''
          }`}
        >
          <dt className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8B8275]">
            Divisional (D9 / D10)
          </dt>
          <dd className="mt-1 text-[13px] leading-snug min-w-0">
            {activeProfile.divisionalCharts.length === 0 ? (
              <span className="text-[#8B8275]">Unavailable</span>
            ) : (
              <div className="flex flex-wrap items-center gap-1.5">
                {activeProfile.divisionalCharts.map((divLabel) => {
                  const matchedSlug = resolveCrossLink(divLabel, 'divisional');
                  return matchedSlug ? (
                    <button
                      key={divLabel}
                      type="button"
                      onClick={() => onSelectTopic(matchedSlug)}
                      title={`View ${activeProfile.planet} ${divLabel} videos`}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#7A634C]/30 bg-[#FDFBF7] hover:bg-[#F1ECE3] px-2 py-0.5 text-xs font-semibold text-[#7A634C] hover:text-[#3D3830] transition-colors cursor-pointer text-left break-words"
                    >
                      <span>{divLabel}</span>
                      <ArrowUpRight className="h-3 w-3 shrink-0" />
                    </button>
                  ) : (
                    <span
                      key={divLabel}
                      className="inline-flex items-center rounded-lg border border-[#3D3830]/10 bg-[#FDFBF7] px-2 py-0.5 text-xs font-medium text-[#3D3830] break-words"
                    >
                      {divLabel}
                    </span>
                  );
                })}
              </div>
            )}
            {showWhatItMeans && d9Match.matched && interpretationContext && (
              <div className="mt-2.5 pt-2 border-t border-[#3D3830]/8">
                <WhatItMeansBlock
                  profileId={interpretationContext.profileId}
                  chartVersion={interpretationContext.chartVersion}
                  conventionsHash={interpretationContext.conventionsHash}
                  canonicalSubjectKey={d9Match.canonicalSubjectKey}
                  scope="natal"
                  temporalIntervalKey="natal"
                  subjectLabel={d9Match.subjectLabel}
                  subjectSummary={d9Match.subjectSummary}
                  themeVariant="learning"
                  compact
                  creditCostLabel={costLabel}
                  creditCost={interpretationContext.policy?.creditCost ?? null}
                  isAdminTestRun={Boolean(interpretationContext.policy?.isAdminTestRun)}
                  isPreviewMode={interpretationContext.isPreviewMode}
                  initialStatus={
                    d9LookupKey ? interpretationContext.itemsByKey[d9LookupKey] || null : null
                  }
                  onStatusChange={interpretationContext.onStatusChange}
                />
              </div>
            )}
          </dd>
        </div>

        {/* 14. Dasha Timing */}
        <div className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2]/60 px-2.5 py-2 sm:px-3 sm:py-2.5 min-w-0">
          <dt className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8B8275]">
            Dasha Timing
          </dt>
          <dd
            className={`mt-1 text-[13px] leading-snug break-words ${
              timingActive ? 'font-semibold text-[#2D6A4F]' : 'font-medium text-[#5C5449]'
            }`}
          >
            {activeProfile.timing.label}
          </dd>
        </div>
      </dl>
    </section>
  );
};

export default PlanetSnapshotCard;
