import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Compass,
  PlayCircle,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { CompiledChartJson } from '../ChartViewer';
import type { ChartInsightsDossierV3 } from '../ChartInsightsPage';
import type {
  ChartInsightsViewModel,
  D1D9ShiftCategory,
  D9DignityTier,
  MitigationStatus,
} from '../../../lib/chartInsightsViewModel';
import {
  buildAskCouncilUrl,
  buildExploreVideosUrl,
  formatOrdinal,
  getPlanetColorTheme,
} from '../../../lib/vimshottariHelpers';
import InsightsComparisonTable, {
  type InsightsComparisonRow,
  type StatusTone,
} from './InsightsComparisonTable';
import type { WhatItMeansContextValue } from '../WhatItMeansBlock';
import { resolveNatalSubjectKey } from '../../../lib/subjectInterpretationKey';

export interface InsightsDetailSharedProps {
  vm: ChartInsightsViewModel;
  chart: CompiledChartJson;
  dossier: ChartInsightsDossierV3 | null;
  profileId?: string;
  profileLabel: string;
  isAiHeroSynthesis: boolean;
  selectedPlanet?: string | null;
  interpretationContext?: WhatItMeansContextValue;
}

function bandToStatusTone(band: 'Strong' | 'Moderate' | 'Challenged'): StatusTone {
  if (band === 'Strong') return 'olive';
  if (band === 'Challenged') return 'clay';
  return 'sand';
}

function shiftToStatusTone(shift: D1D9ShiftCategory): StatusTone {
  if (shift === 'vargottama' || shift === 'elevated') return 'olive';
  if (shift === 'softened' || shift === 'challenged') return 'clay';
  return 'sand';
}

function d9TierToStatusTone(tier: D9DignityTier): StatusTone {
  if (tier === 'Exalted' || tier === 'Own Sign') return 'olive';
  if (tier === 'Debilitated' || tier === 'Enemy') return 'clay';
  return 'sand';
}

function mitigationToStatusTone(status: MitigationStatus): StatusTone {
  if (status === 'Cancelled') return 'olive';
  if (status === 'Mitigated' || status === 'Conditional') return 'sand';
  return 'clay';
}

function kpVerdictToTone(verdict: string): StatusTone {
  if (verdict === 'supportive') return 'olive';
  if (verdict === 'obstructed' || verdict === 'delayed') return 'clay';
  return 'sand';
}

/* ============================================================================
   1. STRENGTHS TAB
   ============================================================================ */
export const StrengthsDetailView: React.FC<InsightsDetailSharedProps> = ({
  vm,
  dossier,
  profileId,
  profileLabel,
  interpretationContext,
}) => {
  const layerA = dossier?.layer_a ?? null;
  const insightsBundle = dossier?.insights_bundle ?? null;
  const insightsInvestigation = dossier?.insights_investigation ?? null;

  const hasAiInvestigated = useMemo(
    () =>
      Boolean(
        insightsInvestigation &&
          [
            ...insightsInvestigation.yogas,
            ...insightsInvestigation.special_formations,
          ].some((i) => i.verificationStatus === 'ai_investigated')
      ),
    [insightsInvestigation]
  );

  // 1a. Dignity, Exaltation & Vargottama Matrix
  const dignityMatrixRows = useMemo<InsightsComparisonRow[]>(() => {
    const rows: InsightsComparisonRow[] = [];
    const pfByPlanet = new Map(
      (layerA?.planetary_facts || []).map((pf) => [pf.planet, pf])
    );

    if (vm.ascendantSummary.isVargottama || vm.ascendantSummary.isPushkaraNavamsha || vm.ascendantSummary.isPushkaraBhaga) {
      const qualNotes = [
        vm.ascendantSummary.isVargottama ? 'Vargottama' : null,
        vm.ascendantSummary.isPushkaraBhaga
          ? 'Pushkara Bhaga'
          : vm.ascendantSummary.isPushkaraNavamsha
          ? 'Pushkara Navamsha'
          : null,
      ]
        .filter(Boolean)
        .join(' · ');

      rows.push({
        id: 'str-matrix-ascendant',
        primary: 'Ascendant (Lagna)',
        primarySubtext: `${vm.ascendantSummary.nakshatra}${vm.ascendantSummary.pada ? ` P${vm.ascendantSummary.pada}` : ''}`,
        mobileKeyFact: `${vm.ascendantSummary.sign} · ${qualNotes}`,
        cells: {
          d1: `${vm.ascendantSummary.sign} (${vm.ascendantSummary.dms})`,
          d9: `${vm.ascendantSummary.d9Sign}${vm.ascendantSummary.isVargottama ? ' · Vargottama' : ''}`,
          pushkaraNb: qualNotes || '—',
          shadbalaBav: `Lagnesh: ${vm.ascendantSummary.lagnesh}`,
        },
        statusText: vm.ascendantSummary.isVargottama ? 'Vargottama' : 'Pushkara',
        statusTone: 'olive',
        insightSummary: vm.ascendantSummary.coreImplication,
        verificationLabel: 'Verified',
        astrologicalDetails: vm.ascendantSummary.astrologicalDetails,
        exploreVideosUrl: buildExploreVideosUrl({
          profileId,
          lens: 'my_chart',
          category: 'ascendant',
        }),
        askCouncilUrl: buildAskCouncilUrl({
          profileId,
          prompt: `Explain the Ascendant strength (${vm.ascendantSummary.sign}, ${qualNotes}) in ${profileLabel}'s chart.`,
          entityRef: vm.ascendantSummary.factRef,
        }),
        whatItMeans: (() => {
          const key = resolveNatalSubjectKey({
            factRef: vm.ascendantSummary.factRef || 'fact:ascendant',
          });
          return key
            ? {
                canonicalSubjectKey: key,
                scope: 'natal' as const,
                temporalIntervalKey: 'natal',
                subjectLabel: `${vm.ascendantSummary.sign} Ascendant · Lagnesh ${vm.ascendantSummary.lagnesh}`,
                subjectSummary: `${vm.ascendantSummary.sign} ${vm.ascendantSummary.dms}, ${qualNotes}`,
              }
            : null;
        })(),
      });
    }

    for (const p of vm.d1Rankings.planetsRanked) {
      const pf = pfByPlanet.get(p.planet);
      const isNode = p.planet === 'Rahu' || p.planet === 'Ketu';
      const theme = getPlanetColorTheme(p.planet);
      const isHighlight =
        p.isVargottama ||
        p.dignity === 'Exalted' ||
        p.dignity === 'Own Sign' ||
        p.dignity === 'Moolatrikona' ||
        p.d9Dignity === 'Exalted' ||
        p.d9Dignity === 'Own Sign' ||
        p.isNeechaBhanga ||
        Boolean(pf?.isPushkaraNavamsha || pf?.isPushkaraBhaga);

      if (!isHighlight && (p.healthScore ?? 0) < 60) continue;

      const quals = [
        p.isVargottama ? 'Vargottama' : null,
        pf?.isPushkaraBhaga
          ? 'Pushkara Bhaga'
          : pf?.isPushkaraNavamsha
          ? 'Pushkara Navamsha'
          : null,
        p.isNeechaBhanga ? 'Neecha Bhanga' : null,
      ]
        .filter(Boolean)
        .join(' · ');

      const sbBavText = isNode
        ? 'N/A (Node)'
        : [
            p.shadbalaVirupas !== null ? `${Math.round(p.shadbalaVirupas)} Virupas` : null,
            p.bavInOccupiedSign !== null ? `${p.bavInOccupiedSign}/8 BAV` : null,
          ]
            .filter(Boolean)
            .join(' · ') || '—';

      const statusLabel = p.isVargottama
        ? 'Vargottama'
        : p.d9Dignity === 'Exalted'
        ? 'D9 Exalted'
        : p.dignity === 'Exalted'
        ? 'D1 Exalted'
        : p.dignity === 'Own Sign' || p.d9Dignity === 'Own Sign'
        ? 'Own Sign'
        : p.isNeechaBhanga
        ? 'Neecha Bhanga'
        : 'Strong';

      rows.push({
        id: `str-matrix-${p.planet.toLowerCase()}`,
        primary: p.planet,
        primarySubtext: `${p.nakshatra}${p.pada ? ` P${p.pada}` : ''}`,
        accentColor: theme.accent,
        mobileKeyFact: `${p.sign} H${p.house} (${p.dignity}) · D9 ${p.d9Dignity}`,
        cells: {
          d1: `${p.sign} · H${p.house} (${p.dignity})`,
          d9: `${p.d9Sign}${p.d9House ? ` · H${p.d9House}` : ''} (${p.d9Dignity})`,
          pushkaraNb: quals || '—',
          shadbalaBav: (
            <span className="font-mono tabular-nums text-xs text-[#3D3830]">
              {sbBavText}
            </span>
          ),
        },
        statusText: statusLabel,
        statusTone: 'olive',
        scoreText: p.healthScore !== null ? `${Math.round(p.healthScore)}/100` : undefined,
        insightSummary: p.summary,
        verificationLabel: 'Verified',
        astrologicalDetails: p.astrologicalDetails,
        exploreVideosUrl: buildExploreVideosUrl({
          profileId,
          lens: 'my_chart',
          category: 'planets',
        }),
        askCouncilUrl: buildAskCouncilUrl({
          profileId,
          prompt: `How do ${p.planet}'s D1 (${p.sign} H${p.house}, ${p.dignity}) and D9 (${p.d9Sign}, ${p.d9Dignity}) strengths express in ${profileLabel}'s chart?`,
          entityRef: p.factRef,
        }),
        whatItMeans: (() => {
          const key = resolveNatalSubjectKey({
            factRef: p.factRef || `fact:planet:${p.planet.toLowerCase()}`,
          });
          return key
            ? {
                canonicalSubjectKey: key,
                scope: 'natal' as const,
                temporalIntervalKey: 'natal',
                subjectLabel: `${p.planet} in ${p.sign} (H${p.house})`,
                subjectSummary: `D1 ${p.sign} H${p.house} (${p.dignity}), D9 ${p.d9Sign} (${p.d9Dignity})${quals ? ` · ${quals}` : ''}`,
              }
            : null;
        })(),
      });
    }

    // Also include remaining specialPlanetaryStrengths not covered as a single planet row (e.g. Digbala if planet wasn't added)
    return rows;
  }, [vm, layerA?.planetary_facts, profileId, profileLabel]);

  // 1b. Validated Yogas & Exchanges Table
  const activeYogaRows = useMemo<InsightsComparisonRow[]>(() => {
    return vm.strengthsBundle.validatedYogasAndExchanges
      .filter((item) => !item.isConditioned)
      .map((item) => {
        const pTheme = item.involvedPlanets[0]
          ? getPlanetColorTheme(item.involvedPlanets[0])
          : null;
        const suggested = (insightsBundle?.suggested_questions_by_id?.[item.id] || []).map(
          (q) => ({
            label: q,
            url: buildAskCouncilUrl({
              profileId,
              prompt: q,
              entityRef: item.factRef || `yoga:${item.id}`,
              formationId: item.id,
            }),
          })
        );
        return {
          id: item.id,
          primary: item.title,
          accentColor: pTheme?.accent,
          mobileKeyFact: `${item.involvedPlanets.join(' + ') || 'Chart'} · ${item.placementLabel}`,
          cells: {
            classification: item.categoryLabel,
            planets: item.involvedPlanets.join(', ') || '—',
            domains: item.placementLabel,
          },
          statusText: item.metricBadge || 'Validated',
          statusTone: 'olive',
          insightSummary: item.summary,
          practicalGuidance: item.practicalGuidance,
          verificationLabel:
            item.verificationStatus === 'ai_investigated' ? 'AI Investigated' : 'Verified',
          astrologicalDetails: item.astrologicalDetails,
          suggestedQuestions: suggested,
          exploreVideosUrl: buildExploreVideosUrl({
            profileId,
            lens: 'my_chart',
            category: 'yogas',
          }),
          askCouncilUrl: buildAskCouncilUrl({
            profileId,
            prompt: `How does ${item.title} manifest in ${profileLabel}'s chart, and which Dashas activate it strongest?`,
            entityRef: item.factRef || `yoga:${item.id}`,
            formationId: item.id,
          }),
          whatItMeans: (() => {
            const key = resolveNatalSubjectKey({
              factRef: item.factRef,
              fallbackPrefix: 'yoga',
              formationId: item.id,
            });
            return key
              ? {
                  canonicalSubjectKey: key,
                  scope: 'natal' as const,
                  temporalIntervalKey: 'natal',
                  subjectLabel: item.title,
                  subjectSummary: `${item.categoryLabel} · ${item.placementLabel}`,
                }
              : null;
          })(),
        };
      });
  }, [vm.strengthsBundle.validatedYogasAndExchanges, insightsBundle?.suggested_questions_by_id, profileId, profileLabel]);

  // Conditioned / Secondary Yogas Table
  const conditionedYogaRows = useMemo<InsightsComparisonRow[]>(() => {
    const fromVm = vm.strengthsBundle.validatedYogasAndExchanges.filter(
      (item) => item.isConditioned
    );
    const seen = new Set(fromVm.map((i) => i.title.trim().toLowerCase()));
    const rows: InsightsComparisonRow[] = fromVm.map((item) => ({
      id: `cond-${item.id}`,
      primary: item.title,
      primarySubtext: item.categoryLabel,
      mobileKeyFact: item.conditionedNote || item.summary,
      cells: {
        planets: item.involvedPlanets.join(', ') || '—',
        condition: item.conditionedNote || item.summary,
      },
      statusText: item.metricBadge || 'Conditioned',
      statusTone: 'sand',
      insightSummary: item.summary,
      verificationLabel: 'Verified',
      astrologicalDetails: item.astrologicalDetails,
      askCouncilUrl: buildAskCouncilUrl({
        profileId,
        prompt: `What conditions affect ${item.title} in ${profileLabel}'s chart?`,
        entityRef: item.factRef || `yoga:${item.id}`,
        formationId: item.id,
      }),
      whatItMeans: (() => {
        const key = resolveNatalSubjectKey({
          factRef: item.factRef,
          fallbackPrefix: 'yoga',
          formationId: item.id,
        });
        return key
          ? {
              canonicalSubjectKey: key,
              scope: 'natal' as const,
              temporalIntervalKey: 'natal',
              subjectLabel: item.title,
              subjectSummary: item.conditionedNote || item.categoryLabel,
            }
          : null;
      })(),
    }));

    for (const [idx, sy] of (layerA?.suppressed_or_cosmetic_yogas || []).entries()) {
      if (seen.has(sy.name.trim().toLowerCase())) continue;
      rows.push({
        id: `supp-row-${idx}`,
        primary: sy.name,
        primarySubtext: 'Conditioned Yoga',
        mobileKeyFact: sy.reason_downgraded,
        cells: {
          planets: '—',
          condition: sy.reason_downgraded,
        },
        statusText: 'Conditioned',
        statusTone: 'sand',
        insightSummary: sy.reason_downgraded,
        verificationLabel: 'Verified',
      });
    }
    return rows;
  }, [vm.strengthsBundle.validatedYogasAndExchanges, layerA?.suppressed_or_cosmetic_yogas, profileId, profileLabel]);

  // 1c. Strong Houses & Ashtakavarga Peaks (SAV >= 28, favorable KP verdict, Lagnesh/Yogakaraka links)
  const strongHouseRows = useMemo<InsightsComparisonRow[]>(() => {
    const pfByPlanet = new Map(
      (layerA?.planetary_facts || []).map((pf) => [pf.planet, pf])
    );
    const lagnesh = vm.ascendantSummary.lagnesh;

    return vm.d1Rankings.housesRanked
      .filter((h) => {
        const lordRoles = pfByPlanet.get(h.lordPlanet)?.functionalRoles || [];
        const hasKeyRole =
          h.lordPlanet === lagnesh ||
          lordRoles.some((r) => /yogakaraka|lagnesh/i.test(r)) ||
          h.occupants.some(
            (o) =>
              o === lagnesh ||
              (pfByPlanet.get(o)?.functionalRoles || []).some((r) =>
                /yogakaraka|lagnesh/i.test(r)
              )
          );
        return h.sav >= 28 || h.kpVerdict === 'supportive' || hasKeyRole;
      })
      .map((h) => {
        const lordRoles = pfByPlanet.get(h.lordPlanet)?.functionalRoles || [];
        const occRoles = h.occupants.flatMap((o) =>
          (pfByPlanet.get(o)?.functionalRoles || []).map((r) => `${o}: ${r}`)
        );
        const linkages: string[] = [];
        if (h.lordPlanet === lagnesh) linkages.push(`Lagnesh ${lagnesh} rules H${h.house}`);
        if (lordRoles.some((r) => /yogakaraka/i.test(r))) {
          linkages.push(`Yogakaraka ${h.lordPlanet} rules`);
        }
        if (h.occupants.includes(lagnesh)) linkages.push(`Lagnesh ${lagnesh} occupies`);
        if (occRoles.length > 0 && linkages.length === 0) linkages.push(occRoles[0]);

        return {
          id: `strong-house-${h.house}`,
          primary: `${formatOrdinal(h.house)} House`,
          primarySubtext: h.domainLabel,
          mobileKeyFact: `${h.houseSign} · ${h.sav} SAV (${h.kpVerdict})`,
          cells: {
            signLord: `${h.houseSign} · Lord ${h.lordPlanet} in H${h.lordPlacedInHouse ?? '?'}`,
            savKp: (
              <span className="font-mono tabular-nums text-xs font-semibold text-[#35674C]">
                {h.sav} SAV · <span className="capitalize">{h.kpVerdict}</span>
              </span>
            ),
            linkage: linkages.join('; ') || (h.sav >= 28 ? 'SAV >= 28 peak' : 'Supportive KP'),
          },
          statusText: h.sav >= 30 ? 'SAV Peak' : 'Supportive',
          statusTone: 'olive',
          scoreText: `${Math.round(h.score)}/100`,
          insightSummary: h.summary,
          verificationLabel: 'Verified',
          astrologicalDetails: h.astrologicalDetails,
          exploreVideosUrl: buildExploreVideosUrl({
            profileId,
            lens: 'my_chart',
            category: 'houses',
          }),
          askCouncilUrl: buildAskCouncilUrl({
            profileId,
            prompt: `Walk me through ${profileLabel}'s strong ${formatOrdinal(h.house)} house (${h.houseSign}, SAV ${h.sav}, KP ${h.kpVerdict}).`,
            entityRef: h.factRef,
          }),
          whatItMeans: (() => {
            const key = resolveNatalSubjectKey({
              factRef: h.factRef || `fact:house:${h.house}`,
            });
            return key
              ? {
                  canonicalSubjectKey: key,
                  scope: 'natal' as const,
                  temporalIntervalKey: 'natal',
                  subjectLabel: `${formatOrdinal(h.house)} House · ${h.domainLabel}`,
                  subjectSummary: `${h.houseSign}, lord ${h.lordPlanet} in H${h.lordPlacedInHouse ?? '?'}, ${h.sav} SAV, KP ${h.kpVerdict}`,
                }
              : null;
          })(),
        };
      });
  }, [vm, layerA?.planetary_facts, profileId, profileLabel]);

  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-[#E8EFE3] border border-[#35674C]/24 p-4 sm:p-7 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#35674C]">
              Supportive Architecture · Complete Strengths Workspace
            </p>
            <h2 className="font-cc-display text-2xl sm:text-3xl font-semibold text-[#35674C] flex items-center gap-2.5">
              <ShieldCheck className="h-6 w-6 shrink-0" />
              <span>Strengths, Yogas &amp; High-Capacity Houses</span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-[#35674C]">
            <span>
              {vm.strengthsBundle.highlightCounters.d9ExaltationsCount} D9 Exalted ·{' '}
              {vm.strengthsBundle.highlightCounters.vargottamaCount} Vargottama ·{' '}
              {vm.strengthsBundle.highlightCounters.validatedYogasCount} Yogas
            </span>
            {hasAiInvestigated && (
              <span className="inline-flex items-center gap-1">
                <Sparkles className="h-3.5 w-3.5" />
                <span>AI Investigated included</span>
              </span>
            )}
          </div>
        </div>

        {/* Table 1: Dignity, Exaltation & Vargottama Matrix */}
        <div className="space-y-2.5">
          <h3 className="font-cc-display text-xl font-semibold text-[#35674C]">
            1. Dignity, Exaltation &amp; Vargottama Matrix
          </h3>
          <InsightsComparisonTable
            primaryHeader="Planet / Body"
            statusHeader="Strength"
            surfaceTone="sage"
            columns={[
              { key: 'd1', label: 'D1 Rashi' },
              { key: 'd9', label: 'D9 Navamsa' },
              { key: 'pushkaraNb', label: 'Pushkara / Neecha Bhanga' },
              { key: 'shadbalaBav', label: 'Shadbala / BAV', align: 'right' },
            ]}
            rows={dignityMatrixRows}
            emptyMessage="Strength distributes steadily across functional house lordships rather than single-planet exaltation peaks."
            interpretationContext={interpretationContext}
          />
        </div>

        {/* Table 2: Validated Yogas & Exchanges */}
        <div className="space-y-2.5">
          <h3 className="font-cc-display text-xl font-semibold text-[#35674C]">
            2. Validated Yogas &amp; Exchanges
          </h3>
          <InsightsComparisonTable
            primaryHeader="Yoga / Exchange"
            statusHeader="YSI / Status"
            surfaceTone="sage"
            columns={[
              { key: 'classification', label: 'Classification' },
              { key: 'planets', label: 'Planets' },
              { key: 'domains', label: 'Active Domains' },
            ]}
            rows={activeYogaRows}
            emptyMessage="This chart expresses strength primarily through house lordships and Dasha pacing rather than classical Yoga stacks."
            interpretationContext={interpretationContext}
          />
        </div>

        {/* Conditioned & Secondary Yogas Table */}
        {conditionedYogaRows.length > 0 && (
          <div className="space-y-2.5">
            <h3 className="font-cc-display text-xl font-semibold text-[#35674C]">
              Secondary &amp; Conditioned Yogas ({conditionedYogaRows.length})
            </h3>
            <InsightsComparisonTable
              primaryHeader="Combination"
              statusHeader="Qualification"
              surfaceTone="sage"
              columns={[
                { key: 'planets', label: 'Planets' },
                { key: 'condition', label: 'Conditioning Note' },
              ]}
              rows={conditionedYogaRows}
              interpretationContext={interpretationContext}
            />
          </div>
        )}

        {/* Table 3: Strong Houses & Ashtakavarga Peaks */}
        <div className="space-y-2.5">
          <h3 className="font-cc-display text-xl font-semibold text-[#35674C]">
            3. Strong Houses &amp; Ashtakavarga Peaks (SAV ≥ 28 · Supportive KP)
          </h3>
          <InsightsComparisonTable
            primaryHeader="House"
            statusHeader="Rating"
            surfaceTone="sage"
            columns={[
              { key: 'signLord', label: 'Sign & Lord' },
              { key: 'savKp', label: 'SAV & KP' },
              { key: 'linkage', label: 'Lagnesh / Yogakaraka Link' },
            ]}
            rows={strongHouseRows}
            emptyMessage="No houses crossed the SAV ≥ 28 or supportive KP threshold in this baseline audit."
            interpretationContext={interpretationContext}
          />
        </div>
      </section>
    </div>
  );
};

/* ============================================================================
   2. CHALLENGES TAB
   ============================================================================ */
export const ChallengesDetailView: React.FC<InsightsDetailSharedProps> = ({
  vm,
  dossier,
  profileId,
  profileLabel,
  interpretationContext,
}) => {
  const layerA = dossier?.layer_a ?? null;
  const insightsBundle = dossier?.insights_bundle ?? null;
  const insightsInvestigation = dossier?.insights_investigation ?? null;

  // 2a. Doshas & Classical Risk Audit
  const doshaAuditRows = useMemo<InsightsComparisonRow[]>(() => {
    const severityByTitle = new Map<string, number>();
    for (const d of layerA?.doshas_and_hidden_risks || []) {
      severityByTitle.set(d.name.trim().toLowerCase(), d.severity_0_10);
    }

    return vm.challengesBundle.doshasAndHiddenWeaknesses
      .filter((row) => row.category === 'dosha')
      .map((row) => {
        const pTheme = row.involvedPlanets[0]
          ? getPlanetColorTheme(row.involvedPlanets[0])
          : null;
        const severity = severityByTitle.get(row.title.trim().toLowerCase());
        const suggested = (insightsBundle?.suggested_questions_by_id?.[row.id] || []).map(
          (q) => ({
            label: q,
            url: buildAskCouncilUrl({
              profileId,
              prompt: q,
              entityRef: row.factRef || `dosha:${row.id}`,
              formationId: row.id,
            }),
          })
        );
        return {
          id: `audit-${row.id}`,
          primary: row.title,
          primarySubtext: row.involvedPlanets.join(' · ') || 'Classical Risk',
          accentColor: pTheme?.accent,
          mobileKeyFact: `${row.triggerDetail}`,
          cells: {
            trigger: row.triggerDetail,
            offset: row.offset,
            severity: (
              <span className="font-mono tabular-nums text-xs font-semibold text-[#844539]">
                {typeof severity === 'number' ? `${severity}/10` : 'Audit'}
              </span>
            ),
          },
          statusText: row.status,
          statusTone: mitigationToStatusTone(row.status),
          insightSummary: row.insightText,
          practicalGuidance: row.practicalSafeguard,
          verificationLabel: 'Verified',
          astrologicalDetails: row.astrologicalDetails,
          suggestedQuestions: suggested,
          exploreVideosUrl: buildExploreVideosUrl({
            profileId,
            lens: 'my_chart',
            category: 'yogas',
          }),
          askCouncilUrl: buildAskCouncilUrl({
            profileId,
            prompt: `Help me understand ${row.title} (${row.triggerDetail}) without fatalism, focusing on its offset (${row.offset}).`,
            entityRef: row.factRef || `dosha:${row.id}`,
            formationId: row.id,
          }),
          whatItMeans: (() => {
            const key = resolveNatalSubjectKey({
              factRef: row.factRef,
              fallbackPrefix: 'dosha',
              formationId: row.id,
            });
            return key
              ? {
                  canonicalSubjectKey: key,
                  scope: 'natal' as const,
                  temporalIntervalKey: 'natal',
                  subjectLabel: row.title,
                  subjectSummary: `${row.triggerDetail} · Offset: ${row.offset}`,
                }
              : null;
          })(),
        };
      });
  }, [
    vm.challengesBundle.doshasAndHiddenWeaknesses,
    layerA?.doshas_and_hidden_risks,
    insightsBundle?.suggested_questions_by_id,
    profileId,
    profileLabel,
  ]);

  // 2b. Planetary Sensitivities & Hidden Weaknesses Table
  const sensitivityAndHiddenRows = useMemo<InsightsComparisonRow[]>(() => {
    const pfByPlanet = new Map(
      (layerA?.planetary_facts || []).map((pf) => [pf.planet, pf])
    );

    const planetaryRows: InsightsComparisonRow[] = vm.challengesBundle.planetaryChallenges.map(
      (row) => {
        const pf = pfByPlanet.get(row.planet);
        const pTheme = getPlanetColorTheme(row.planet);
        const exactSignals: string[] = [row.challengeDetail];
        if (
          pf?.isCombust &&
          pf.sunSeparationDeg !== null &&
          !/\d+\.\d+°/.test(row.challengeDetail)
        ) {
          exactSignals.push(`Combust (${pf.sunSeparationDeg.toFixed(1)}° from Sun)`);
        }

        return {
          id: `sens-${row.id}`,
          primary: row.subject,
          primarySubtext: 'Planetary Sensitivity',
          accentColor: pTheme.accent,
          mobileKeyFact: exactSignals.join(' · '),
          cells: {
            signal: exactSignals.join(' · '),
            mitigation: row.mitigatingInfluence,
          },
          statusText: row.status,
          statusTone: mitigationToStatusTone(row.status),
          insightSummary: row.insightText,
          practicalGuidance:
            row.status === 'Cancelled'
              ? 'Classical cancellation reduces strain; work with this planet intentionally during its Dasha.'
              : 'Support with steady pacing, clear boundaries, and conscious habit design during active periods.',
          verificationLabel: 'Verified',
          astrologicalDetails: row.astrologicalDetails,
          exploreVideosUrl: buildExploreVideosUrl({
            profileId,
            lens: 'my_chart',
            category: 'planets',
          }),
          askCouncilUrl: buildAskCouncilUrl({
            profileId,
            prompt: `Explain ${row.subject} (${exactSignals.join(', ')}) and its balancing context (${row.mitigatingInfluence}) in ${profileLabel}'s chart.`,
            entityRef: row.factRef || `sensitivity:${row.id}`,
            formationId: row.id,
          }),
          whatItMeans: (() => {
            const key = resolveNatalSubjectKey({
              factRef: row.factRef,
              fallbackPrefix: 'sensitivity',
              formationId: row.id,
            });
            return key
              ? {
                  canonicalSubjectKey: key,
                  scope: 'natal' as const,
                  temporalIntervalKey: 'natal',
                  subjectLabel: row.subject,
                  subjectSummary: `${exactSignals.join(' · ')} · Balancing: ${row.mitigatingInfluence}`,
                }
              : null;
          })(),
        };
      }
    );

    // Include hidden_weaknesses items explicitly
    const hiddenRows: InsightsComparisonRow[] = vm.challengesBundle.doshasAndHiddenWeaknesses
      .filter((row) => row.category === 'hidden_weakness')
      .map((row) => {
        const pTheme = row.involvedPlanets[0]
          ? getPlanetColorTheme(row.involvedPlanets[0])
          : null;
        const suggested = (insightsBundle?.suggested_questions_by_id?.[row.id] || []).map(
          (q) => ({
            label: q,
            url: buildAskCouncilUrl({
              profileId,
              prompt: q,
              entityRef: row.factRef || `weakness:${row.id}`,
              formationId: row.id,
            }),
          })
        );
        const invMatch = insightsInvestigation?.hidden_weaknesses?.find((h) => h.id === row.id);
        return {
          id: `hidden-${row.id}`,
          primary: row.title,
          primarySubtext: 'Hidden Weakness',
          accentColor: pTheme?.accent,
          mobileKeyFact: row.triggerDetail,
          cells: {
            signal: row.triggerDetail,
            mitigation: row.offset,
          },
          statusText: row.status,
          statusTone: mitigationToStatusTone(row.status),
          insightSummary: row.insightText,
          practicalGuidance: row.practicalSafeguard,
          verificationLabel:
            invMatch?.verificationStatus === 'ai_investigated' ? 'AI Investigated' : 'Verified',
          astrologicalDetails: row.astrologicalDetails,
          suggestedQuestions: suggested,
          exploreVideosUrl: buildExploreVideosUrl({
            profileId,
            lens: 'my_chart',
            category: 'special_placements',
          }),
          askCouncilUrl: buildAskCouncilUrl({
            profileId,
            prompt: `Walk me through ${row.title} (${row.involvedPlanets.join(', ')}) in ${profileLabel}'s chart and how to work with it constructively.`,
            entityRef: row.factRef || `weakness:${row.id}`,
            formationId: row.id,
          }),
          whatItMeans: (() => {
            const key = resolveNatalSubjectKey({
              factRef: row.factRef,
              fallbackPrefix: 'weakness',
              formationId: row.id,
            });
            return key
              ? {
                  canonicalSubjectKey: key,
                  scope: 'natal' as const,
                  temporalIntervalKey: 'natal',
                  subjectLabel: row.title,
                  subjectSummary: `${row.triggerDetail} · Offset: ${row.offset}`,
                }
              : null;
          })(),
        };
      });

    return [...planetaryRows, ...hiddenRows];
  }, [
    vm.challengesBundle.planetaryChallenges,
    vm.challengesBundle.doshasAndHiddenWeaknesses,
    layerA?.planetary_facts,
    insightsBundle?.suggested_questions_by_id,
    insightsInvestigation?.hidden_weaknesses,
    profileId,
    profileLabel,
  ]);

  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-[#F2E5DE] border border-[#A45E50]/26 p-4 sm:p-7 space-y-6">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#A45E50]">
            Friction Patterns Paired With Real Offsets
          </p>
          <h2 className="font-cc-display text-2xl sm:text-3xl font-semibold text-[#844539] flex items-center gap-2.5">
            <ShieldAlert className="h-6 w-6 shrink-0" />
            <span>Challenges, Doshas &amp; Planetary Sensitivities</span>
          </h2>
          <p className="text-base text-[#5C5449] leading-relaxed max-w-3xl">
            Every structural tension is examined alongside its D9 Navamsa support, Jupiterian or benefic offsets, and practical safeguards — zero fatalism.
          </p>
        </div>

        {/* Table 1: Doshas & Classical Risk Audit */}
        <div className="space-y-2.5">
          <h3 className="font-cc-display text-xl font-semibold text-[#844539]">
            1. Doshas &amp; Classical Risk Audit
          </h3>
          <InsightsComparisonTable
            primaryHeader="Dosha / Risk"
            primaryColClassName="w-[26%] min-w-[200px] lg:min-w-[230px]"
            statusHeader="Status"
            surfaceTone="terracotta"
            columns={[
              { key: 'trigger', label: 'D1 Trigger' },
              { key: 'offset', label: 'D9 / Offset' },
              { key: 'severity', label: 'Severity', align: 'right' },
            ]}
            rows={doshaAuditRows}
            emptyMessage="No classical Dosha signatures were flagged in this chart's structural audit."
            interpretationContext={interpretationContext}
          />
        </div>

        {/* Table 2: Planetary Sensitivities & Hidden Weaknesses */}
        <div className="space-y-2.5">
          <h3 className="font-cc-display text-xl font-semibold text-[#844539]">
            2. Planetary Sensitivities &amp; Hidden Weaknesses
          </h3>
          <InsightsComparisonTable
            primaryHeader="Subject"
            primaryColClassName="w-[26%] min-w-[200px] lg:min-w-[230px]"
            statusHeader="Status"
            surfaceTone="terracotta"
            columns={[
              { key: 'signal', label: 'Sensitivity / Degree Detail' },
              { key: 'mitigation', label: 'Balancing Factor' },
            ]}
            rows={sensitivityAndHiddenRows}
            emptyMessage="No debilitations, tight combustions, planetary wars, or sensitive degree junctions require special caution here."
            interpretationContext={interpretationContext}
          />
        </div>
      </section>
    </div>
  );
};

/* ============================================================================
   3. PLANETS TAB
   ============================================================================ */
export const PlanetsDetailView: React.FC<InsightsDetailSharedProps> = ({
  vm,
  dossier,
  profileId,
  profileLabel,
  isAiHeroSynthesis,
  selectedPlanet = null,
  interpretationContext,
}) => {
  const hasHealthScores = useMemo(
    () => vm.d1Rankings.planetsRanked.some((p) => p.healthScore !== null),
    [vm.d1Rankings.planetsRanked]
  );
  const [sortMode, setSortMode] = useState<'ranked' | 'traditional'>(() =>
    hasHealthScores ? 'ranked' : 'traditional'
  );

  const layerA = dossier?.layer_a ?? null;
  const insightsBundle = dossier?.insights_bundle ?? null;

  const planetRows = useMemo<InsightsComparisonRow[]>(() => {
    const pfByPlanet = new Map(
      (layerA?.planetary_facts || []).map((pf) => [pf.planet, pf])
    );
    const list =
      sortMode === 'ranked'
        ? vm.d1Rankings.planetsRanked
        : vm.d1Rankings.planetsTraditional;

    return list.map((pfRow) => {
      const pf = pfByPlanet.get(pfRow.planet);
      const isNode = pfRow.planet === 'Rahu' || pfRow.planet === 'Ketu';
      const pTheme = getPlanetColorTheme(pfRow.planet);
      const stage2Summary = insightsBundle?.planet_summaries_by_name?.[pfRow.planet];

      const conditions: string[] = [];
      if (pfRow.isVargottama) conditions.push('Vargottama');
      if (pfRow.isRetrograde) conditions.push('Retrograde');
      if (pfRow.isCombust) {
        conditions.push(
          pf?.sunSeparationDeg !== null && pf?.sunSeparationDeg !== undefined
            ? `Combust (${pf.sunSeparationDeg.toFixed(1)}°)`
            : 'Combust'
        );
      }
      if (pfRow.isNeechaBhanga) conditions.push('Neecha Bhanga');
      if (pf?.isPushkaraBhaga) conditions.push('Pushkara Bhaga');
      else if (pf?.isPushkaraNavamsha) conditions.push('Pushkara Navamsha');
      if (pf?.isGandanta) conditions.push('Gandanta');
      if (pf?.isMrityuBhaga) conditions.push('Mrityu Bhaga');
      if (pf?.inGrahaYuddha) conditions.push('Graha Yuddha');

      const extraDetails: string[] = [...pfRow.astrologicalDetails];
      if (pf) {
        extraDetails.push(
          `Avasthas: ${pf.baladiAvastha} / ${pf.jagradadiAvastha} / ${pf.deeptaadiAvastha}`
        );
        if (pf.aspectsHouses.length > 0) {
          extraDetails.push(
            `Aspects Houses: ${pf.aspectsHouses.map((h) => `H${h}`).join(', ')}`
          );
        }
        if (pf.conjunctionsWithOrbs.length > 0) {
          extraDetails.push(
            `Conjunctions: ${pf.conjunctionsWithOrbs
              .map((c) => `${c.planet} (${c.orbDeg.toFixed(1)}°)`)
              .join(', ')}`
          );
        } else if (pf.conjunctWith.length > 0) {
          extraDetails.push(`Conjunct: ${pf.conjunctWith.join(', ')}`);
        }
      }

      return {
        id: `detail-planet-${pfRow.planet.toLowerCase()}`,
        primary: pfRow.planet,
        primarySubtext: pfRow.functionalNature,
        accentColor: pTheme.accent,
        mobileKeyFact: `${pfRow.sign} H${pfRow.house} · ${pfRow.dignity}`,
        cells: {
          d1SignDeg: (
            <div>
              <div className="font-medium text-[#3D3830]">{pfRow.sign}</div>
              <div className="font-mono tabular-nums text-xs text-[#5C5449]">{pfRow.dms}</div>
            </div>
          ),
          houseChalit: (
            <span className="font-mono tabular-nums text-sm text-[#3D3830]">
              H{pfRow.house}
              {pfRow.chalitHouse !== pfRow.house ? ` (C: H${pfRow.chalitHouse})` : ''}
            </span>
          ),
          nakshatra: (
            <div>
              <div className="text-[#3D3830]">{pfRow.nakshatra}</div>
              {pfRow.pada !== null && (
                <div className="text-xs text-[#5C5449]">Pada {pfRow.pada}</div>
              )}
            </div>
          ),
          d1Dignity: pfRow.dignity,
          d9Dignity: (
            <div>
              <div className="text-[#3D3830]">{pfRow.d9Dignity}</div>
              <div className="text-xs text-[#5C5449]">
                {pfRow.d9Sign}
                {pfRow.d9House ? ` H${pfRow.d9House}` : ''}
              </div>
            </div>
          ),
          conditions:
            conditions.length > 0 ? (
              conditions.join(' · ')
            ) : isNode ? (
              <span className="text-xs text-[#8B8275]">Lunar Node</span>
            ) : (
              '—'
            ),
        },
        statusText: pfRow.band,
        statusTone: bandToStatusTone(pfRow.band),
        scoreText:
          pfRow.healthScore !== null ? `${Math.round(pfRow.healthScore)}/100` : undefined,
        insightSummary: stage2Summary || pfRow.summary,
        verificationLabel:
          stage2Summary && isAiHeroSynthesis ? 'AI Synthesis' : 'Verified',
        astrologicalDetails: extraDetails,
        exploreVideosUrl: buildExploreVideosUrl({
          profileId,
          lens: 'my_chart',
          category: 'planets',
        }),
        askCouncilUrl: buildAskCouncilUrl({
          profileId,
          prompt: `Interpret ${pfRow.planet} in ${pfRow.sign} House ${pfRow.house} (${pfRow.nakshatra}${pfRow.pada ? ` Pada ${pfRow.pada}` : ''}, ${pfRow.dignity}) in ${profileLabel}'s chart.`,
          entityRef: pfRow.factRef,
        }),
        whatItMeans: (() => {
          const key = resolveNatalSubjectKey({
            factRef: pfRow.factRef || `fact:planet:${pfRow.planet.toLowerCase()}`,
          });
          return key
            ? {
                canonicalSubjectKey: key,
                scope: 'natal' as const,
                temporalIntervalKey: 'natal',
                subjectLabel: `${pfRow.planet} in ${pfRow.sign} (H${pfRow.house})`,
                subjectSummary: `${pfRow.sign} ${pfRow.dms}, H${pfRow.house}, ${pfRow.nakshatra}${pfRow.pada ? ` P${pfRow.pada}` : ''}, ${pfRow.dignity} · D9 ${pfRow.d9Sign} (${pfRow.d9Dignity})`,
              }
            : null;
        })(),
      };
    });
  }, [
    vm.d1Rankings.planetsRanked,
    vm.d1Rankings.planetsTraditional,
    sortMode,
    layerA?.planetary_facts,
    insightsBundle?.planet_summaries_by_name,
    isAiHeroSynthesis,
    profileId,
    profileLabel,
  ]);

  return (
    <section className="rounded-3xl bg-[#E9DDCA] border border-[#92775B]/25 p-4 sm:p-7 space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#7A634C]">
            D1 Rashi Master Planetary Matrix
          </p>
          <h2 className="font-cc-display text-2xl sm:text-3xl font-semibold text-[#3D3830]">
            Nine-Planet Comparative Audit
          </h2>
        </div>

        <div className="flex flex-wrap sm:inline-flex w-full sm:w-auto max-w-full rounded-2xl sm:rounded-full border border-[#92775B]/30 bg-[#FDFBF7] p-1 gap-1">
          <button
            type="button"
            onClick={() => setSortMode('ranked')}
            className={`min-h-[40px] flex-1 sm:flex-initial rounded-xl sm:rounded-full px-3 sm:px-4 py-1 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap text-center ${
              sortMode === 'ranked'
                ? 'bg-[#7A634C] text-[#FAF7F2]'
                : 'text-[#5C5449] hover:text-[#3D3830]'
            }`}
          >
            Ranked (Strongest → Lowest)
          </button>
          <button
            type="button"
            onClick={() => setSortMode('traditional')}
            className={`min-h-[40px] flex-1 sm:flex-initial rounded-xl sm:rounded-full px-3 sm:px-4 py-1 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap text-center ${
              sortMode === 'traditional'
                ? 'bg-[#7A634C] text-[#FAF7F2]'
                : 'text-[#5C5449] hover:text-[#3D3830]'
            }`}
          >
            Traditional (Sun → Ketu)
          </button>
        </div>
      </div>

      <InsightsComparisonTable
        primaryHeader="Planet"
        statusHeader="Health"
        surfaceTone="caramel"
        nowrapHeaders
        highlightedRowId={
          selectedPlanet ? `detail-planet-${selectedPlanet.toLowerCase()}` : null
        }
        columns={[
          { key: 'd1SignDeg', label: 'D1' },
          { key: 'houseChalit', label: 'House' },
          { key: 'nakshatra', label: 'Nakshatra' },
          { key: 'd1Dignity', label: 'D1 Dignity' },
          { key: 'd9Dignity', label: 'D9' },
          { key: 'conditions', label: 'Conditions' },
        ]}
        rows={planetRows}
        interpretationContext={interpretationContext}
      />
    </section>
  );
};

/* ============================================================================
   4. HOUSES TAB
   ============================================================================ */
export const HousesDetailView: React.FC<InsightsDetailSharedProps> = ({
  vm,
  dossier,
  profileId,
  profileLabel,
  isAiHeroSynthesis,
  interpretationContext,
}) => {
  const [sortMode, setSortMode] = useState<'ranked' | 'traditional'>('ranked');
  const layerA = dossier?.layer_a ?? null;
  const insightsBundle = dossier?.insights_bundle ?? null;

  const houseRows = useMemo<InsightsComparisonRow[]>(() => {
    const lordshipByHouse = new Map(
      (layerA?.house_lordships || []).map((hl) => [hl.house, hl])
    );
    const list =
      sortMode === 'ranked'
        ? vm.d1Rankings.housesRanked
        : vm.d1Rankings.housesTraditional;

    return list.map((h) => {
      const hl = lordshipByHouse.get(h.house);
      const aiSummary = insightsBundle?.house_summaries_by_num?.[String(h.house)];
      const extraDetails = [...h.astrologicalDetails];
      if (hl?.mutualAspectWithLordPlanets?.length) {
        extraDetails.push(
          `Mutual aspect with lord: ${hl.mutualAspectWithLordPlanets.join(', ')}`
        );
      }
      if (hl?.lordFunctionalRoles?.length) {
        extraDetails.push(
          `Lord functional roles: ${hl.lordFunctionalRoles.join(', ')}`
        );
      }

      return {
        id: `detail-house-${h.house}`,
        primary: `${formatOrdinal(h.house)} House`,
        primarySubtext: h.domainLabel,
        mobileKeyFact: `${h.houseSign} · ${h.sav} SAV (${h.kpVerdict})`,
        cells: {
          sign: h.houseSign,
          lord: (
            <div>
              <div className="font-medium text-[#3D3830]">
                {h.lordPlanet} in H{h.lordPlacedInHouse ?? '?'}
              </div>
              <div className="text-xs text-[#5C5449]">
                {h.lordPlacedInSign} · {h.lordDignity}
              </div>
            </div>
          ),
          occupants: h.occupants.length > 0 ? h.occupants.join(', ') : '—',
          aspectsIn:
            h.aspectedByPlanets.length > 0 ? h.aspectedByPlanets.join(', ') : '—',
          sav: (
            <span className="font-mono tabular-nums font-semibold text-[#3D3830]">
              {h.sav}
            </span>
          ),
        },
        statusText: h.kpVerdict,
        statusTone: kpVerdictToTone(h.kpVerdict),
        scoreText: `${Math.round(h.score)}/100`,
        insightSummary: aiSummary || h.summary,
        verificationLabel:
          aiSummary && isAiHeroSynthesis ? 'AI Synthesis' : 'Verified',
        astrologicalDetails: extraDetails,
        exploreVideosUrl: buildExploreVideosUrl({
          profileId,
          lens: 'my_chart',
          category: 'houses',
        }),
        askCouncilUrl: buildAskCouncilUrl({
          profileId,
          prompt: `Walk me through ${profileLabel}'s ${formatOrdinal(h.house)} house (${h.houseSign}, lord ${h.lordPlanet} in H${h.lordPlacedInHouse ?? '?'}, SAV ${h.sav}, KP ${h.kpVerdict}).`,
          entityRef: h.factRef,
        }),
        whatItMeans: (() => {
          const key = resolveNatalSubjectKey({
            factRef: h.factRef || `fact:house:${h.house}`,
          });
          return key
            ? {
                canonicalSubjectKey: key,
                scope: 'natal' as const,
                temporalIntervalKey: 'natal',
                subjectLabel: `${formatOrdinal(h.house)} House · ${h.domainLabel}`,
                subjectSummary: `${h.houseSign}, lord ${h.lordPlanet} in H${h.lordPlacedInHouse ?? '?'}, occupants ${h.occupants.join(', ') || 'none'}, ${h.sav} SAV, KP ${h.kpVerdict}`,
              }
            : null;
        })(),
      };
    });
  }, [
    vm.d1Rankings.housesRanked,
    vm.d1Rankings.housesTraditional,
    sortMode,
    layerA?.house_lordships,
    insightsBundle?.house_summaries_by_num,
    isAiHeroSynthesis,
    profileId,
    profileLabel,
  ]);

  return (
    <section className="rounded-3xl bg-[#E9DDCA] border border-[#92775B]/25 p-4 sm:p-7 space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#7A634C]">
            12-Bhava Capacity, Lordships &amp; KP Significators
          </p>
          <h2 className="font-cc-display text-2xl sm:text-3xl font-semibold text-[#3D3830]">
            12-House Strength &amp; Promise
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          <div className="flex flex-wrap sm:inline-flex w-full sm:w-auto max-w-full rounded-2xl sm:rounded-full border border-[#92775B]/30 bg-[#FDFBF7] p-1 gap-1">
            <button
              type="button"
              onClick={() => setSortMode('ranked')}
              className={`min-h-[40px] flex-1 sm:flex-initial rounded-xl sm:rounded-full px-3 sm:px-4 py-1 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap text-center ${
                sortMode === 'ranked'
                  ? 'bg-[#7A634C] text-[#FAF7F2]'
                  : 'text-[#5C5449] hover:text-[#3D3830]'
              }`}
            >
              Ranked (Highest → Lowest)
            </button>
            <button
              type="button"
              onClick={() => setSortMode('traditional')}
              className={`min-h-[40px] flex-1 sm:flex-initial rounded-xl sm:rounded-full px-3 sm:px-4 py-1 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap text-center ${
                sortMode === 'traditional'
                  ? 'bg-[#7A634C] text-[#FAF7F2]'
                  : 'text-[#5C5449] hover:text-[#3D3830]'
              }`}
            >
              House Order (1 → 12)
            </button>
          </div>

          <Link
            to={buildExploreVideosUrl({
              profileId,
              lens: 'my_chart',
              category: 'houses',
            })}
            className="min-h-[42px] inline-flex items-center gap-1.5 rounded-full border border-[#92775B]/35 bg-[#FDFBF7] px-4 py-2 text-xs font-semibold text-[#7A634C] hover:bg-[#FAF7F2] whitespace-nowrap shrink-0"
          >
            <PlayCircle className="h-3.5 w-3.5 text-[#92775B]" />
            <span>Explore House Videos</span>
          </Link>
        </div>
      </div>

      <InsightsComparisonTable
        primaryHeader="House & Domain"
        statusHeader="KP Promise / Score"
        surfaceTone="caramel"
        columns={[
          { key: 'sign', label: 'Sign' },
          { key: 'lord', label: 'Lord & Placement' },
          { key: 'occupants', label: 'Occupants' },
          { key: 'aspectsIn', label: 'Aspects In' },
          { key: 'sav', label: 'SAV', align: 'right' },
        ]}
        rows={houseRows}
        interpretationContext={interpretationContext}
      />
    </section>
  );
};

/* ============================================================================
   5. NAVAMSA TAB
   ============================================================================ */
export const NavamsaDetailView: React.FC<InsightsDetailSharedProps> = ({
  vm,
  dossier,
  profileId,
  profileLabel,
  interpretationContext,
}) => {
  const layerA = dossier?.layer_a ?? null;

  const matrixRows = useMemo<InsightsComparisonRow[]>(() => {
    const D9_RANK: Record<D9DignityTier, number> = {
      Exalted: 6,
      'Own Sign': 5,
      Friendly: 4,
      Neutral: 3,
      Enemy: 2,
      Debilitated: 1,
    };

    const sorted = [...vm.d9SnapshotAndMatrix.d1D9Matrix].sort((a, b) => {
      const vDiff = Number(b.isVargottama) - Number(a.isVargottama);
      if (vDiff !== 0) return vDiff;
      return D9_RANK[b.d9Dignity] - D9_RANK[a.d9Dignity];
    });

    return sorted.map((row) => {
      const theme = getPlanetColorTheme(row.planet);
      return {
        id: `nav-matrix-${row.planet.toLowerCase()}`,
        primary: row.planet,
        primarySubtext: row.isVargottama ? 'Vargottama' : undefined,
        accentColor: theme.accent,
        mobileKeyFact: `${row.d1Sign} H${row.d1House} → D9 ${row.d9Sign} (${row.d9Dignity})`,
        cells: {
          d1Place: `${row.d1Sign} · H${row.d1House}`,
          d1Dig: row.d1Dignity,
          arrow: (
            <span className="inline-flex items-center justify-center text-[#92775B]" aria-hidden="true">
              <ArrowRight className="h-4 w-4" />
            </span>
          ),
          d9Place: `${row.d9Sign}${row.d9House ? ` · H${row.d9House}` : ''}`,
          d9Dig: row.d9Dignity,
        },
        statusText: row.shiftLabel,
        statusTone: shiftToStatusTone(row.shiftCategory),
        insightSummary: row.summary,
        verificationLabel: 'Verified',
        astrologicalDetails: row.astrologicalDetails,
        exploreVideosUrl: buildExploreVideosUrl({
          profileId,
          lens: 'my_chart',
          category: 'd9',
        }),
        askCouncilUrl: buildAskCouncilUrl({
          profileId,
          prompt: `Compare ${row.planet}'s D1 (${row.d1Sign} H${row.d1House}, ${row.d1Dignity}) and D9 Navamsa (${row.d9Sign}, ${row.d9Dignity}) placements in ${profileLabel}'s chart.`,
          entityRef: row.factRef,
        }),
        whatItMeans: (() => {
          const key = resolveNatalSubjectKey({
            factRef: `fact:planet_d1_d9:${row.planet.toLowerCase()}`,
          });
          return key
            ? {
                canonicalSubjectKey: key,
                scope: 'natal' as const,
                temporalIntervalKey: 'natal',
                subjectLabel: `${row.planet} · D1 → D9 Transition`,
                subjectSummary: `D1 ${row.d1Sign} H${row.d1House} (${row.d1Dignity}) → D9 ${row.d9Sign}${row.d9House ? ` H${row.d9House}` : ''} (${row.d9Dignity}) · ${row.shiftLabel}`,
              }
            : null;
        })(),
      };
    });
  }, [vm.d9SnapshotAndMatrix.d1D9Matrix, profileId, profileLabel]);

  // D1 House Lords in D9
  const d1LordInD9Rows = useMemo<InsightsComparisonRow[]>(() => {
    const entries = (layerA?.d1_lord_in_varga_house || [])
      .filter((x) => x.varga === 'D9')
      .sort((a, b) => a.d1House - b.d1House);

    return entries.map((entry) => {
      const theme = getPlanetColorTheme(entry.lordPlanet);
      const tone: StatusTone =
        /exalt|own/i.test(entry.vargaDignity)
          ? 'olive'
          : /debil|enemy/i.test(entry.vargaDignity)
          ? 'clay'
          : 'sand';
      return {
        id: `d1-d9-lord-${entry.d1House}`,
        primary: `${formatOrdinal(entry.d1House)} House Lord`,
        accentColor: theme.accent,
        mobileKeyFact: `${entry.lordPlanet} → D9 H${entry.vargaHouse} (${entry.vargaSign})`,
        cells: {
          lord: entry.lordPlanet,
          d9Placement: `D9 H${entry.vargaHouse} · ${entry.vargaSign}`,
        },
        statusText: entry.vargaDignity,
        statusTone: tone,
        insightSummary: `The lord of D1 ${formatOrdinal(entry.d1House)} House (${entry.lordPlanet}) lands in D9 House ${entry.vargaHouse} (${entry.vargaSign}, ${entry.vargaDignity}), coloring how that house matures inwardly.`,
        verificationLabel: 'Verified',
        askCouncilUrl: buildAskCouncilUrl({
          profileId,
          prompt: `What does D1 ${formatOrdinal(entry.d1House)} lord ${entry.lordPlanet} occupying D9 House ${entry.vargaHouse} (${entry.vargaSign}, ${entry.vargaDignity}) indicate in ${profileLabel}'s chart?`,
          entityRef: entry.factRef,
        }),
        whatItMeans: (() => {
          const key = resolveNatalSubjectKey({
            factRef: entry.factRef || `fact:house_lord:${entry.d1House}`,
          });
          return key
            ? {
                canonicalSubjectKey: key,
                scope: 'natal' as const,
                temporalIntervalKey: 'natal',
                subjectLabel: `${formatOrdinal(entry.d1House)} House Lord (${entry.lordPlanet})`,
                subjectSummary: `D1 H${entry.d1House} lord ${entry.lordPlanet} in D9 H${entry.vargaHouse} (${entry.vargaSign}, ${entry.vargaDignity})`,
              }
            : null;
        })(),
      };
    });
  }, [layerA?.d1_lord_in_varga_house, profileId, profileLabel]);

  // Complete Jaimini Chara Karakas (ordered AK -> DK)
  const karakaRows = useMemo<InsightsComparisonRow[]>(() => {
    const ORDER = ['AK', 'AmK', 'BK', 'MK', 'PK', 'GK', 'DK'];
    const sorted = [...vm.coreTriadAndKarakas.charaKarakas].sort((a, b) => {
      const ia = ORDER.indexOf(a.code);
      const ib = ORDER.indexOf(b.code);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });

    return sorted.map((k) => {
      const theme = getPlanetColorTheme(k.planet);
      return {
        id: `nav-karaka-${k.code}`,
        primary: `${k.code} · ${k.role}`,
        primarySubtext: k.dms,
        accentColor: theme.accent,
        mobileKeyFact: `${k.planet} · D1 ${k.d1Sign} H${k.d1House} → D9 ${k.d9Sign}`,
        cells: {
          planet: <span className="font-semibold text-[#3D3830]">{k.planet}</span>,
          d1: `${k.d1Sign} · H${k.d1House}`,
          d9: `${k.d9Sign}${k.d9House ? ` · H${k.d9House}` : ''}`,
        },
        statusText:
          k.karakamshaSign && k.karakamshaSign !== '—'
            ? `Karakamsha: ${k.karakamshaSign}`
            : undefined,
        statusTone: 'neutral',
        verificationLabel: 'Verified',
        astrologicalDetails: k.astrologicalDetails,
        askCouncilUrl: buildAskCouncilUrl({
          profileId,
          prompt: `Explain ${k.role} (${k.code}: ${k.planet} in D1 ${k.d1Sign} H${k.d1House} and D9 ${k.d9Sign}) in ${profileLabel}'s chart.`,
          entityRef: k.factRef,
        }),
        whatItMeans: (() => {
          const key = resolveNatalSubjectKey({
            factRef: k.factRef || `fact:karaka:${k.code.toLowerCase()}`,
          });
          return key
            ? {
                canonicalSubjectKey: key,
                scope: 'natal' as const,
                temporalIntervalKey: 'natal',
                subjectLabel: `${k.code} · ${k.role} (${k.planet})`,
                subjectSummary: `${k.planet} (${k.dms}) in D1 ${k.d1Sign} H${k.d1House}, D9 ${k.d9Sign}`,
              }
            : null;
        })(),
      };
    });
  }, [vm.coreTriadAndKarakas.charaKarakas, profileId, profileLabel]);

  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-[#E9DDCA] border border-[#92775B]/25 p-4 sm:p-7 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#7A634C]">
              Inner Maturation &amp; Classical D9 Dignity (No Invented D9 Scores)
            </p>
            <h2 className="font-cc-display text-2xl sm:text-3xl font-semibold text-[#3D3830]">
              Navamsa (D1 vs D9) &amp; Jaimini Karakas
            </h2>
          </div>
          <Link
            to={buildExploreVideosUrl({
              profileId,
              lens: 'my_chart',
              category: 'd9',
            })}
            className="min-h-[44px] inline-flex items-center gap-1.5 rounded-full border border-[#92775B]/35 bg-[#FDFBF7] px-4 py-2 text-xs font-semibold text-[#7A634C] hover:bg-[#FAF7F2] whitespace-nowrap shrink-0"
          >
            <PlayCircle className="h-3.5 w-3.5 text-[#92775B]" />
            <span>Explore D9 Videos</span>
          </Link>
        </div>

        <div className="rounded-2xl bg-[#FDFBF7] border border-[#3D3830]/12 p-5 space-y-2.5">
          <p className="text-base text-[#3D3830] leading-relaxed">
            {vm.d9SnapshotAndMatrix.navamsaSummary}
          </p>
          <p className="text-sm text-[#5C5449]">
            Lagna shifts from{' '}
            <strong className="text-[#3D3830]">{vm.d9SnapshotAndMatrix.ascendantD1Sign}</strong>{' '}
            (D1) to{' '}
            <strong className="text-[#3D3830]">{vm.d9SnapshotAndMatrix.ascendantD9Sign}</strong>{' '}
            (D9)
            {vm.d9SnapshotAndMatrix.vargottamaAscendant ? ' — Vargottama Ascendant.' : '.'}
          </p>
        </div>

        {/* Classical D9 Dignity Tier Groups */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {vm.d9SnapshotAndMatrix.d9GroupedOrder.map((group) => {
            const tone = d9TierToStatusTone(group.tier);
            const accentText =
              tone === 'olive'
                ? 'text-[#35674C]'
                : tone === 'clay'
                ? 'text-[#A45E50]'
                : 'text-[#7A5D28]';
            return (
              <div
                key={group.tier}
                className="rounded-2xl bg-[#FDFBF7] border border-[#3D3830]/12 px-4 py-3 space-y-1"
              >
                <p className={`text-xs font-semibold uppercase tracking-[0.1em] ${accentText}`}>
                  D9 {group.tier} ({group.rows.length})
                </p>
                <p className="text-sm text-[#3D3830] leading-relaxed">
                  {group.rows
                    .map(
                      (r) =>
                        `${r.planet} (${r.d9Sign}${r.isVargottama ? ', Vargottama' : ''})`
                    )
                    .join(', ')}
                </p>
              </div>
            );
          })}
        </div>

        {/* D1 Rashi vs D9 Navamsa Comparison Matrix */}
        <div className="space-y-2.5">
          <h3 className="font-cc-display text-xl font-semibold text-[#3D3830]">
            D1 Rashi vs. D9 Navamsa Comparison Matrix
          </h3>
          <InsightsComparisonTable
            primaryHeader="Planet"
            statusHeader="D1→D9 Shift"
            surfaceTone="caramel"
            columns={[
              { key: 'd1Place', label: 'D1 Sign & House' },
              { key: 'd1Dig', label: 'D1 Dignity' },
              { key: 'arrow', label: '→', align: 'center' },
              { key: 'd9Place', label: 'D9 Sign & House' },
              { key: 'd9Dig', label: 'D9 Dignity' },
            ]}
            rows={matrixRows}
            interpretationContext={interpretationContext}
          />
        </div>

        {/* D1 House Lords in D9 */}
        {d1LordInD9Rows.length > 0 && (
          <div className="space-y-2.5">
            <h3 className="font-cc-display text-xl font-semibold text-[#3D3830]">
              D1 House Lords Placed in D9 Navamsa
            </h3>
            <InsightsComparisonTable
              primaryHeader="D1 House"
              statusHeader="D9 Dignity"
              surfaceTone="parchment"
              columns={[
                { key: 'lord', label: 'D1 House Lord' },
                { key: 'd9Placement', label: 'D9 House & Sign' },
              ]}
              rows={d1LordInD9Rows}
              interpretationContext={interpretationContext}
            />
          </div>
        )}

        {/* Complete Jaimini Chara Karakas & Arudhas */}
        {karakaRows.length > 0 && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-cc-display text-xl font-semibold text-[#3D3830]">
                Jaimini Chara Karakas (AK → DK) &amp; Arudha Padas
              </h3>
              {vm.coreTriadAndKarakas.karakamshaSign !== '—' && (
                <span className="text-sm font-medium text-[#5C5449]">
                  Karakamsha Sign:{' '}
                  <strong className="text-[#3D3830]">
                    {vm.coreTriadAndKarakas.karakamshaSign}
                  </strong>
                </span>
              )}
            </div>

            <InsightsComparisonTable
              primaryHeader="Karaka Role"
              statusHeader="Karakamsha"
              surfaceTone="parchment"
              columns={[
                { key: 'planet', label: 'Planet' },
                { key: 'd1', label: 'D1 Placement' },
                { key: 'd9', label: 'D9 Placement' },
              ]}
              rows={karakaRows}
              interpretationContext={interpretationContext}
            />

            {vm.coreTriadAndKarakas.arudhas.length > 0 && (
              <div className="rounded-2xl bg-[#FDFBF7] border border-[#3D3830]/12 p-4 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#7A634C]">
                  Arudha Padas
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5">
                  {vm.coreTriadAndKarakas.arudhas.map((a) => (
                    <div
                      key={a.code}
                      className="rounded-xl bg-[#FAF7F2] border border-[#3D3830]/10 px-3 py-2 text-sm"
                    >
                      <span className="font-mono text-xs font-semibold text-[#7A634C]">
                        {a.code}
                      </span>
                      <p className="font-medium text-[#3D3830]">
                        {a.padaSign} (H{a.houseFromLagna})
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
};

/* ============================================================================
   6. SPECIAL PATTERNS TAB
   ============================================================================ */
export const SpecialPatternsDetailView: React.FC<InsightsDetailSharedProps> = ({
  vm,
  dossier,
  profileId,
  profileLabel,
  interpretationContext,
}) => {
  const layerA = dossier?.layer_a ?? null;
  const insightsBundle = dossier?.insights_bundle ?? null;

  // 6a. Planetary Meetings & Exchanges Table (Conjunctions, Mutual Aspects, Graha Yuddha, Parivartana, Special Formations)
  const meetingsRows = useMemo<InsightsComparisonRow[]>(() => {
    const rows: InsightsComparisonRow[] = [];

    for (const [idx, conj] of (layerA?.aspects_matrix?.conjunctions || []).entries()) {
      const fId = `conjunction_${idx + 1}`;
      const orbsText = conj.pairsWithOrbs
        .map((po) => `${po.pair[0]}–${po.pair[1]} ${po.orbDeg.toFixed(1)}°`)
        .join(', ');
      rows.push({
        id: conj.factRef || fId,
        primary: `House ${conj.house} Conjunction (${conj.sign})`,
        primarySubtext: conj.planets.length >= 3 ? 'Stellium Cluster' : 'Planetary Meeting',
        mobileKeyFact: `${conj.planets.join(' + ')}${orbsText ? ` · ${orbsText}` : ''}`,
        cells: {
          type: conj.planets.length >= 3 ? 'Stellium / Conjunction' : 'Conjunction',
          planets: conj.planets.join(' + '),
          details: orbsText || `${conj.sign} House ${conj.house}`,
        },
        statusText: conj.planets.length >= 3 ? 'Stellium' : 'Active',
        statusTone: conj.planets.length >= 3 ? 'sand' : 'neutral',
        insightSummary: `${conj.planets.join(', ')} share ${conj.sign} in House ${conj.house}, blending their significations in one arena.`,
        verificationLabel: 'Verified',
        astrologicalDetails: orbsText ? [`Angular orbs: ${orbsText}`] : undefined,
        askCouncilUrl: buildAskCouncilUrl({
          profileId,
          prompt: `How do ${conj.planets.join(', ')} blend in ${conj.sign} House ${conj.house} for ${profileLabel}?`,
          entityRef: conj.factRef,
          formationId: fId,
        }),
        whatItMeans: (() => {
          const key = resolveNatalSubjectKey({
            factRef: conj.factRef,
            fallbackPrefix: 'formation',
            formationId: fId,
          });
          return key
            ? {
                canonicalSubjectKey: key,
                scope: 'natal' as const,
                temporalIntervalKey: 'natal',
                subjectLabel: `House ${conj.house} Conjunction (${conj.sign})`,
                subjectSummary: `${conj.planets.join(' + ')} in ${conj.sign} H${conj.house}`,
              }
            : null;
        })(),
      });
    }

    for (const [idx, ma] of (layerA?.aspects_matrix?.mutual_aspects || []).entries()) {
      const fId = `mutual_aspect_${idx + 1}`;
      rows.push({
        id: ma.factRef || fId,
        primary: `Mutual Aspect: ${ma.planets[0]} ↔ ${ma.planets[1]}`,
        primarySubtext: 'Samasaptaka Drishti',
        mobileKeyFact: `${ma.planets[0]} ↔ ${ma.planets[1]}`,
        cells: {
          type: 'Mutual Aspect',
          planets: `${ma.planets[0]} ↔ ${ma.planets[1]}`,
          details: 'Direct 7th-house mutual sight',
        },
        statusText: 'Dialogue',
        statusTone: 'neutral',
        insightSummary: `${ma.planets[0]} and ${ma.planets[1]} cast opposing 7th aspects onto one another, creating a direct ongoing conversation.`,
        verificationLabel: 'Verified',
        askCouncilUrl: buildAskCouncilUrl({
          profileId,
          prompt: `Interpret the mutual 7th-aspect link between ${ma.planets[0]} and ${ma.planets[1]} in ${profileLabel}'s chart.`,
          entityRef: ma.factRef,
          formationId: fId,
        }),
        whatItMeans: (() => {
          const key = resolveNatalSubjectKey({
            factRef: ma.factRef,
            fallbackPrefix: 'formation',
            formationId: fId,
          });
          return key
            ? {
                canonicalSubjectKey: key,
                scope: 'natal' as const,
                temporalIntervalKey: 'natal',
                subjectLabel: `Mutual Aspect: ${ma.planets[0]} ↔ ${ma.planets[1]}`,
                subjectSummary: `${ma.planets[0]} and ${ma.planets[1]} exchange direct 7th aspect`,
              }
            : null;
        })(),
      });
    }

    for (const [idx, gy] of (layerA?.aspects_matrix?.graha_yuddha || []).entries()) {
      const fId = `graha_yuddha_${idx + 1}`;
      rows.push({
        id: gy.factRef || fId,
        primary: `Graha Yuddha: ${gy.planets.join(' vs ')}`,
        primarySubtext: `${gy.sign} · H${gy.house}`,
        mobileKeyFact: `${gy.orbDeg.toFixed(2)}° orb in ${gy.sign} H${gy.house}`,
        cells: {
          type: 'Planetary War',
          planets: gy.planets.join(' vs '),
          details: `${gy.orbDeg.toFixed(2)}° orb in ${gy.sign} H${gy.house}`,
        },
        statusText: 'Close Orb',
        statusTone: 'clay',
        insightSummary: `Tight proximity within ${gy.orbDeg.toFixed(2)}° in ${gy.sign} (House ${gy.house}) sharpens tension between these two planetary themes.`,
        verificationLabel: 'Verified',
        askCouncilUrl: buildAskCouncilUrl({
          profileId,
          prompt: `How does Graha Yuddha between ${gy.planets.join(' and ')} (${gy.orbDeg.toFixed(2)}° orb in ${gy.sign} H${gy.house}) work in ${profileLabel}'s chart?`,
          entityRef: gy.factRef,
          formationId: fId,
        }),
        whatItMeans: (() => {
          const key = resolveNatalSubjectKey({
            factRef: gy.factRef,
            fallbackPrefix: 'formation',
            formationId: fId,
          });
          return key
            ? {
                canonicalSubjectKey: key,
                scope: 'natal' as const,
                temporalIntervalKey: 'natal',
                subjectLabel: `Graha Yuddha: ${gy.planets.join(' vs ')}`,
                subjectSummary: `${gy.orbDeg.toFixed(2)}° orb in ${gy.sign} House ${gy.house}`,
              }
            : null;
        })(),
      });
    }

    for (const [idx, ex] of (layerA?.aspects_matrix?.parivartana_exchanges || []).entries()) {
      const fId = `parivartana_${idx + 1}`;
      rows.push({
        id: ex.factRef || fId,
        primary: `Parivartana: ${ex.planets[0]} ↔ ${ex.planets[1]}`,
        primarySubtext: `Houses ${ex.houses[0]} & ${ex.houses[1]}`,
        mobileKeyFact: `${ex.signs[0]} ↔ ${ex.signs[1]}`,
        cells: {
          type: 'Sign Exchange',
          planets: `${ex.planets[0]} ↔ ${ex.planets[1]}`,
          details: `H${ex.houses[0]} (${ex.signs[0]}) ↔ H${ex.houses[1]} (${ex.signs[1]})`,
        },
        statusText: 'Exchange',
        statusTone: 'olive',
        insightSummary: `${ex.planets[0]} and ${ex.planets[1]} occupy each other's signs, binding Houses ${ex.houses[0]} and ${ex.houses[1]} into mutual reinforcement.`,
        verificationLabel: 'Verified',
        askCouncilUrl: buildAskCouncilUrl({
          profileId,
          prompt: `Explain the Parivartana sign exchange between ${ex.planets[0]} (House ${ex.houses[0]}) and ${ex.planets[1]} (House ${ex.houses[1]}) in ${profileLabel}'s chart.`,
          entityRef: ex.factRef,
          formationId: fId,
        }),
        whatItMeans: (() => {
          const key = resolveNatalSubjectKey({
            factRef: ex.factRef,
            fallbackPrefix: 'formation',
            formationId: fId,
          });
          return key
            ? {
                canonicalSubjectKey: key,
                scope: 'natal' as const,
                temporalIntervalKey: 'natal',
                subjectLabel: `Parivartana: ${ex.planets[0]} ↔ ${ex.planets[1]}`,
                subjectSummary: `H${ex.houses[0]} (${ex.signs[0]}) ↔ H${ex.houses[1]} (${ex.signs[1]})`,
              }
            : null;
        })(),
      });
    }

    for (const sf of vm.distinctivePatterns.specialFormationsList) {
      if (/^(parivartana|graha yuddha)/i.test(sf.title)) continue;
      rows.push({
        id: sf.id,
        primary: sf.title,
        primarySubtext: 'Special Formation',
        mobileKeyFact: sf.involvedPlanets.join(', ') || sf.title,
        cells: {
          type: 'Investigated Formation',
          planets: sf.involvedPlanets.join(', ') || 'Chart-wide',
          details: sf.mitigatingConditions[0] || 'Structural pattern',
        },
        statusText: sf.verificationStatus === 'ai_investigated' ? 'AI Investigated' : 'Verified',
        statusTone: 'olive',
        insightSummary: sf.qualificationNotes,
        practicalGuidance: sf.practicalGuidance,
        verificationLabel:
          sf.verificationStatus === 'ai_investigated' ? 'AI Investigated' : 'Verified',
        astrologicalDetails: sf.astrologicalDetails,
        exploreVideosUrl: buildExploreVideosUrl({
          profileId,
          lens: 'my_chart',
          category: 'special_placements',
        }),
        askCouncilUrl: buildAskCouncilUrl({
          profileId,
          prompt: `Tell me more about ${sf.title} in ${profileLabel}'s chart.`,
          entityRef: sf.factRef || `formation:${sf.id}`,
          formationId: sf.id,
        }),
        whatItMeans: (() => {
          const key = resolveNatalSubjectKey({
            factRef: sf.factRef,
            fallbackPrefix: 'formation',
            formationId: sf.id,
          });
          return key
            ? {
                canonicalSubjectKey: key,
                scope: 'natal' as const,
                temporalIntervalKey: 'natal',
                subjectLabel: sf.title,
                subjectSummary: sf.involvedPlanets.join(', ') || 'Special Formation',
              }
            : null;
        })(),
      });
    }

    return rows;
  }, [layerA?.aspects_matrix, vm.distinctivePatterns.specialFormationsList, profileId, profileLabel]);

  // 6b. Special Degrees Strip Data
  const degreeNotes = useMemo(() => {
    const pushkara: string[] = [];
    const gandanta: string[] = [];
    const mrityu: string[] = [];
    const combust: string[] = [];
    const asc = layerA?.ascendant_fact;
    if (asc?.isPushkaraBhaga || asc?.isPushkaraNavamsha) {
      pushkara.push(`Ascendant (${asc.sign} ${asc.dms})`);
    }
    if (asc?.isGandanta) gandanta.push(`Ascendant (${asc.sign} ${asc.dms})`);
    if (asc?.isMrityuBhaga) mrityu.push(`Ascendant (${asc.sign} ${asc.dms})`);

    for (const pf of layerA?.planetary_facts || []) {
      if (pf.isPushkaraBhaga || pf.isPushkaraNavamsha) {
        pushkara.push(
          `${pf.planet} (${pf.sign} H${pf.house}${pf.isPushkaraBhaga ? ', Pushkara Bhaga' : ''})`
        );
      }
      if (pf.isGandanta) gandanta.push(`${pf.planet} (${pf.sign} ${pf.dms} H${pf.house})`);
      if (pf.isMrityuBhaga) {
        mrityu.push(
          `${pf.planet} (${pf.sign} ${pf.mrityuBhagaDegree ?? pf.dms}° H${pf.house})`
        );
      }
      if (pf.isCombust) {
        combust.push(
          `${pf.planet} (${pf.sunSeparationDeg !== null ? `${pf.sunSeparationDeg.toFixed(1)}° from Sun` : 'combust'})`
        );
      }
    }
    return { pushkara, gandanta, mrityu, combust };
  }, [layerA?.ascendant_fact, layerA?.planetary_facts]);

  // Life Domain Pre-Audits (with positive vs friction bars)
  const domainAudits = useMemo(() => {
    const dpa = layerA?.domain_pre_audits;
    const la = insightsBundle?.life_areas;
    return [
      {
        key: 'career',
        title: 'Career & Public Authority',
        summary: la?.career || dpa?.career?.structural_verdict || '',
        subnote: [
          dpa?.career?.best_mode ? `Mode: ${dpa.career.best_mode}` : null,
          dpa?.career?.d1_vs_d10_contrast || null,
        ]
          .filter(Boolean)
          .join(' · '),
        pos: dpa?.career?.positive_weights_0_100 ?? null,
        fric: dpa?.career?.friction_weights_0_100 ?? null,
      },
      {
        key: 'wealth',
        title: 'Wealth & Accumulation',
        summary: la?.wealth || dpa?.wealth?.structural_verdict || '',
        subnote: [
          dpa?.wealth?.d2_hora_and_al_note || null,
          dpa?.wealth?.leakage_flags?.length
            ? `Watch: ${dpa.wealth.leakage_flags.join(', ')}`
            : null,
        ]
          .filter(Boolean)
          .join(' · '),
        pos: dpa?.wealth?.positive_weights_0_100 ?? null,
        fric: dpa?.wealth?.friction_weights_0_100 ?? null,
      },
      {
        key: 'relationships',
        title: 'Relationships & Partnership',
        summary: la?.relationships || dpa?.marriage?.structural_verdict || '',
        subnote: dpa?.marriage?.d1_vs_d9_contrast || '',
        pos: dpa?.marriage?.positive_weights_0_100 ?? null,
        fric: dpa?.marriage?.friction_weights_0_100 ?? null,
      },
      {
        key: 'health_and_mind',
        title: 'Health, Mind & Resilience',
        summary:
          la?.health_and_mind ||
          [
            dpa?.health_and_mind?.physical_resilience,
            dpa?.health_and_mind?.mental_pattern,
          ]
            .filter(Boolean)
            .join(' '),
        subnote: dpa?.health_and_mind?.key_anchors?.join(', ') || '',
        pos: null,
        fric: null,
      },
      {
        key: 'growth_and_relocation',
        title: 'Growth, Travel & Relocation',
        summary: la?.growth_and_relocation || dpa?.foreign_and_relocation?.promise_level || '',
        subnote: dpa?.foreign_and_relocation?.key_anchors?.join(', ') || '',
        pos: null,
        fric: null,
      },
    ].filter((x) => Boolean(x.summary));
  }, [layerA?.domain_pre_audits, insightsBundle?.life_areas]);

  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/14 p-4 sm:p-7 space-y-6">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#7A634C]">
            Planetary Meetings, Sensitive Degrees &amp; Domain Audits
          </p>
          <h2 className="font-cc-display text-2xl sm:text-3xl font-semibold text-[#3D3830] flex items-center gap-2.5">
            <Compass className="h-6 w-6 text-[#92775B] shrink-0" />
            <span>Special Patterns &amp; Life Domain Pre-Audits</span>
          </h2>
        </div>

        {/* 1. Planetary Meetings & Exchanges Table */}
        <div className="space-y-2.5">
          <h3 className="font-cc-display text-xl font-semibold text-[#3D3830]">
            1. Planetary Meetings, Aspects &amp; Exchanges
          </h3>
          <InsightsComparisonTable
            primaryHeader="Pattern"
            statusHeader="Signal"
            surfaceTone="parchment"
            columns={[
              { key: 'type', label: 'Type' },
              { key: 'planets', label: 'Planets' },
              { key: 'details', label: 'Orbs / Placement' },
            ]}
            rows={meetingsRows}
            emptyMessage="No multi-planet conjunctions, mutual aspects, planetary wars, or Parivartana exchanges recorded."
            interpretationContext={interpretationContext}
          />
        </div>

        {/* 2. Special Degrees & Dispositor Strip */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-2xl bg-[#E9DDCA]/55 border border-[#92775B]/25 p-4 space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-[0.11em] text-[#7A634C]">
              Dispositor Chain &amp; Stelliums
            </p>
            <p className="text-base font-semibold text-[#3D3830]">
              {vm.distinctivePatterns.dispositorChain.finalDispositorOrLoop}
            </p>
            <p className="text-base text-[#5C5449] leading-relaxed">
              {vm.distinctivePatterns.dispositorChain.netControlNote}
            </p>
            {vm.distinctivePatterns.dispositorChain.bhavaChalitShifts.length > 0 && (
              <p className="text-sm text-[#5C5449]">
                <strong className="text-[#3D3830]">Bhava Chalit Shifts: </strong>
                {vm.distinctivePatterns.dispositorChain.bhavaChalitShifts.join('; ')}
              </p>
            )}
            {vm.distinctivePatterns.stelliums.length > 0 && (
              <div className="pt-2 border-t border-[#3D3830]/10 space-y-1.5">
                {vm.distinctivePatterns.stelliums.map((st) => (
                  <p key={st.id} className="text-sm text-[#3D3830]">
                    <strong>Stellium ({st.sign} H{st.house}): </strong>
                    {st.planets.join(' + ')}
                    {st.orbsSummary ? ` (${st.orbsSummary})` : ''}
                  </p>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/12 p-4 space-y-2 text-sm text-[#5C5449]">
            <p className="text-xs font-semibold uppercase tracking-[0.11em] text-[#7A634C]">
              Sensitive &amp; Nourishing Degrees
            </p>
            <p>
              <strong className="text-[#35674C]">Pushkara Grace: </strong>
              {degreeNotes.pushkara.length > 0 ? degreeNotes.pushkara.join('; ') : 'None'}
            </p>
            <p>
              <strong className="text-[#844539]">Gandanta Junctions: </strong>
              {degreeNotes.gandanta.length > 0 ? degreeNotes.gandanta.join('; ') : 'None'}
            </p>
            <p>
              <strong className="text-[#844539]">Mrityu Bhaga: </strong>
              {degreeNotes.mrityu.length > 0 ? degreeNotes.mrityu.join('; ') : 'None'}
            </p>
            <p>
              <strong className="text-[#7A5D28]">Combustion: </strong>
              {degreeNotes.combust.length > 0 ? degreeNotes.combust.join('; ') : 'None'}
            </p>
          </div>
        </div>

        {/* 3. Special Reference Points */}
        <div className="rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/12 p-5 space-y-2 text-base text-[#5C5449] leading-relaxed">
          <p className="text-xs font-semibold uppercase tracking-[0.11em] text-[#7A634C]">
            Special Reference Points
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2">
            <p>
              <strong className="text-[#3D3830]">Indu Lagna: </strong>
              {vm.distinctivePatterns.specialPoints.induLagna}
            </p>
            <p>
              <strong className="text-[#3D3830]">Shri Lagna: </strong>
              {vm.distinctivePatterns.specialPoints.shriLagna}
            </p>
            <p>
              <strong className="text-[#3D3830]">Badhaka Principle: </strong>
              {vm.distinctivePatterns.specialPoints.badhakaNote}
            </p>
            {vm.distinctivePatterns.specialPoints.kendradhipatiNotes.length > 0 && (
              <p>
                <strong className="text-[#3D3830]">Kendradhipati Notes: </strong>
                {vm.distinctivePatterns.specialPoints.kendradhipatiNotes.join('; ')}
              </p>
            )}
          </div>
        </div>

        {/* 4. Life Domain Pre-Audits (Support vs Friction visual bars) */}
        {domainAudits.length > 0 && (
          <div className="space-y-3">
            <h3 className="font-cc-display text-xl font-semibold text-[#3D3830]">
              Life Domain Pre-Audits (Support vs. Friction Weights)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {domainAudits.map((dom) => (
                <div
                  key={dom.key}
                  className="rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/12 p-4 space-y-2.5"
                >
                  <h4 className="font-cc-display text-lg font-semibold text-[#3D3830]">
                    {dom.title}
                  </h4>
                  <p className="text-base text-[#3D3830] leading-relaxed">{dom.summary}</p>
                  {dom.subnote && (
                    <p className="text-sm text-[#5C5449] leading-relaxed">{dom.subnote}</p>
                  )}

                  {dom.pos !== null && dom.fric !== null && (
                    <div className="pt-2 border-t border-[#3D3830]/10 space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="text-[#35674C] font-mono tabular-nums">
                          Support {Math.round(dom.pos)}
                        </span>
                        <span className="text-[#A45E50] font-mono tabular-nums">
                          Friction {Math.round(dom.fric)}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="h-2 rounded-full bg-[#E8EFE3] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#35674C]"
                            style={{ width: `${Math.min(100, Math.max(4, dom.pos))}%` }}
                          />
                        </div>
                        <div className="h-2 rounded-full bg-[#F2E5DE] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#A45E50]"
                            style={{ width: `${Math.min(100, Math.max(4, dom.fric))}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {vm.finalSynthesis && (
          <div className="rounded-2xl bg-[#E9DDCA]/65 border border-[#92775B]/25 p-5 text-base text-[#3D3830] leading-relaxed">
            <strong className="text-[#3D3830]">Final Synthesis: </strong>
            {vm.finalSynthesis}
          </div>
        )}
      </section>
    </div>
  );
};
