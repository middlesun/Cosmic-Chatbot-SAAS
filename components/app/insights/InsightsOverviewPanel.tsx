import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Layers,
  MessageSquare,
  PlayCircle,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { CompiledChartJson } from '../ChartViewer';
import type { ChartInsightsDossierV3 } from '../ChartInsightsPage';
import { VimshottariDashaExplorer } from '../dasha/VimshottariDashaExplorer';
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
import WhatItMeansBlock, {
  getObservatoryActionButtonClass,
  getObservatoryActionIconClass,
  type WhatItMeansContextValue,
} from '../WhatItMeansBlock';
import {
  formatWhatItMeansCostLabel,
  makeSubjectLookupKey,
  resolveNatalSubjectKey,
} from '../../../lib/subjectInterpretationKey';

export interface InsightsOverviewPanelProps {
  vm: ChartInsightsViewModel;
  chart: CompiledChartJson;
  dossier: ChartInsightsDossierV3 | null;
  profileId?: string;
  profileLabel: string;
  birthDate?: string | null;
  isAiHeroSynthesis: boolean;
  onSelectTab: (tabId: 'strengths' | 'challenges' | 'navamsa' | 'planets' | 'houses' | 'special_patterns') => void;
  interpretationContext?: WhatItMeansContextValue;
}

function d9TierTone(tier: D9DignityTier): StatusTone {
  if (tier === 'Exalted' || tier === 'Own Sign') return 'olive';
  if (tier === 'Debilitated' || tier === 'Enemy') return 'clay';
  return 'sand';
}

function shiftTone(shift: D1D9ShiftCategory): StatusTone {
  if (shift === 'vargottama' || shift === 'elevated') return 'olive';
  if (shift === 'challenged' || shift === 'softened') return 'clay';
  return 'sand';
}

function mitigationTone(status: MitigationStatus): StatusTone {
  if (status === 'Cancelled') return 'olive';
  if (status === 'Mitigated' || status === 'Conditional') return 'sand';
  return 'clay';
}

function bandToneClasses(band: 'Strong' | 'Moderate' | 'Challenged'): string {
  if (band === 'Strong') return 'text-[#35674C]';
  if (band === 'Challenged') return 'text-[#A45E50]';
  return 'text-[#7A5D28]';
}

export const InsightsOverviewPanel: React.FC<InsightsOverviewPanelProps> = ({
  vm,
  chart,
  dossier,
  profileId,
  profileLabel,
  birthDate,
  isAiHeroSynthesis,
  onSelectTab,
  interpretationContext,
}) => {
  const [showConditionedYogas, setShowConditionedYogas] = useState(false);

  const layerA = dossier?.layer_a ?? null;
  const insightsBundle = dossier?.insights_bundle ?? null;

  // Block 1: Featured 3 Jaimini Karakas (AK, AmK, DK) for the top 6-card strip
  const featuredKarakas = useMemo(() => {
    const targets: Array<{ code: string; label: string; match: RegExp }> = [
      { code: 'AK', label: 'Atmakaraka', match: /atma/i },
      { code: 'AmK', label: 'Amatyakaraka', match: /amatya/i },
      { code: 'DK', label: 'Darakaraka', match: /dara/i },
    ];
    return targets
      .map((t) => {
        const found = vm.coreTriadAndKarakas.charaKarakas.find(
          (k) => k.code === t.code || t.match.test(k.role)
        );
        return found ? { ...found, shortRole: t.label } : null;
      })
      .filter((item): item is NonNullable<typeof item> => Boolean(item));
  }, [vm.coreTriadAndKarakas.charaKarakas]);

  const reinforcedPlanets = useMemo(
    () =>
      vm.d9SnapshotAndMatrix.d1D9Matrix.filter(
        (r) =>
          r.shiftCategory === 'vargottama' ||
          r.shiftCategory === 'elevated' ||
          r.d9Dignity === 'Exalted' ||
          r.d9Dignity === 'Own Sign'
      ),
    [vm.d9SnapshotAndMatrix.d1D9Matrix]
  );

  // Block 3: D1-D9 Matrix rows
  const matrixRows = useMemo<InsightsComparisonRow[]>(() => {
    return vm.d9SnapshotAndMatrix.d1D9Matrix.map((row) => {
      const theme = getPlanetColorTheme(row.planet);
      return {
        id: `matrix-${row.planet}`,
        primary: row.planet,
        primarySubtext: row.isVargottama ? 'Vargottama' : undefined,
        accentColor: theme.accent,
        mobileKeyFact: `D1 ${row.d1Sign} (H${row.d1House}) → D9 ${row.d9Sign}`,
        cells: {
          d1: (
            <div>
              <div className="font-medium text-[#3D3830]">
                {row.d1Sign} · H{row.d1House}
              </div>
              <div className="text-xs text-[#5C5449]">{row.d1Dignity}</div>
            </div>
          ),
          d9: (
            <div>
              <div className="font-medium text-[#3D3830]">
                {row.d9Sign}
                {row.d9House ? ` · H${row.d9House}` : ''}
              </div>
              <div className="text-xs text-[#5C5449]">{row.d9Dignity}</div>
            </div>
          ),
        },
        statusText: row.shiftLabel,
        statusTone: shiftTone(row.shiftCategory),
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
          prompt: `Compare ${row.planet}'s D1 placement (${row.d1Sign} H${row.d1House}, ${row.d1Dignity}) with D9 Navamsa (${row.d9Sign}, ${row.d9Dignity}) in ${profileLabel}'s chart.`,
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

  // Block 4a: Special Planetary Strengths (all untruncated)
  const specialStrengthRows = useMemo<InsightsComparisonRow[]>(() => {
    return vm.strengthsBundle.specialPlanetaryStrengths.map((item) => {
      const firstPlanet = item.involvedPlanets[0];
      const theme = firstPlanet ? getPlanetColorTheme(firstPlanet) : null;
      const suggested = (insightsBundle?.suggested_questions_by_id?.[item.id] || []).map((q) => ({
        label: q,
        url: buildAskCouncilUrl({
          profileId,
          prompt: q,
          entityRef: item.factRef || `strength:${item.id}`,
          formationId: item.id,
        }),
      }));

      return {
        id: item.id,
        primary: item.title,
        primarySubtext: item.categoryLabel,
        accentColor: theme?.accent,
        mobileKeyFact: item.placementLabel,
        cells: {
          placement: item.placementLabel,
          planets: item.involvedPlanets.join(', ') || '—',
        },
        statusText: item.metricBadge || item.categoryLabel,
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
          category: 'planets',
        }),
        askCouncilUrl: buildAskCouncilUrl({
          profileId,
          prompt: `Walk me through ${item.title} (${item.placementLabel}) in ${profileLabel}'s chart and how to use this strength constructively.`,
          entityRef: item.factRef || `strength:${item.id}`,
          formationId: item.id,
        }),
        whatItMeans: (() => {
          const key = resolveNatalSubjectKey({
            factRef: item.factRef,
            fallbackPrefix: 'formation',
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
  }, [
    vm.strengthsBundle.specialPlanetaryStrengths,
    insightsBundle?.suggested_questions_by_id,
    profileId,
    profileLabel,
  ]);

  // Block 4b: D1 -> D9 Reinforcement rows
  const reinforcementRows = useMemo<InsightsComparisonRow[]>(() => {
    return vm.d9SnapshotAndMatrix.d1D9Matrix
      .filter(
        (r) =>
          r.shiftCategory === 'vargottama' ||
          r.shiftCategory === 'elevated' ||
          r.d9Dignity === 'Exalted' ||
          r.d9Dignity === 'Own Sign'
      )
      .map((row) => {
        const theme = getPlanetColorTheme(row.planet);
        return {
          id: `reinforce-${row.planet}`,
          primary: row.planet,
          accentColor: theme.accent,
          mobileKeyFact: `${row.d1Sign} (${row.d1Dignity}) → D9 ${row.d9Sign} (${row.d9Dignity})`,
          cells: {
            d1: `${row.d1Sign} H${row.d1House} · ${row.d1Dignity}`,
            d9: `${row.d9Sign}${row.d9House ? ` H${row.d9House}` : ''} · ${row.d9Dignity}`,
          },
          statusText: row.shiftLabel,
          statusTone: 'olive',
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
            prompt: `How does ${row.planet}'s D9 Navamsa position (${row.d9Sign}, ${row.d9Dignity}) reinforce its D1 placement (${row.d1Sign} H${row.d1House}) in ${profileLabel}'s chart?`,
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

  // Block 4c: Active vs Conditioned Yogas, Parivartana & Supportive Formations
  const activeYogasAndSupportRows = useMemo<InsightsComparisonRow[]>(() => {
    const activeYogas = vm.strengthsBundle.validatedYogasAndExchanges.filter(
      (item) => !item.isConditioned
    );
    const combined = [...activeYogas, ...vm.strengthsBundle.pushkaraAndHighHouses];
    return combined.map((item) => {
      const firstPlanet = item.involvedPlanets[0];
      const theme = firstPlanet ? getPlanetColorTheme(firstPlanet) : null;
      const suggested = (insightsBundle?.suggested_questions_by_id?.[item.id] || []).map((q) => ({
        label: q,
        url: buildAskCouncilUrl({
          profileId,
          prompt: q,
          entityRef: item.factRef || `yoga:${item.id}`,
          formationId: item.id,
        }),
      }));

      return {
        id: item.id,
        primary: item.title,
        primarySubtext: item.categoryLabel,
        accentColor: theme?.accent,
        mobileKeyFact: item.involvedPlanets.join(', ') || item.placementLabel,
        cells: {
          planets: item.involvedPlanets.join(', ') || '—',
          basis: item.placementLabel,
        },
        statusText: item.metricBadge || 'Active',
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
          prompt: `How does ${item.title} manifest in ${profileLabel}'s chart and which life chapters activate it?`,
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
  }, [
    vm.strengthsBundle.validatedYogasAndExchanges,
    vm.strengthsBundle.pushkaraAndHighHouses,
    insightsBundle?.suggested_questions_by_id,
    profileId,
    profileLabel,
  ]);

  const conditionedStrengthItems = useMemo(() => {
    const fromBundle = vm.strengthsBundle.validatedYogasAndExchanges.filter(
      (item) => item.isConditioned
    );
    const fromSuppressed = (layerA?.suppressed_or_cosmetic_yogas || []).map((sy, idx) => ({
      id: `suppressed-yoga-${idx}`,
      title: sy.name,
      note: sy.reason_downgraded,
    }));
    const seen = new Set(fromBundle.map((b) => b.title.trim().toLowerCase()));
    const merged: Array<{ id: string; title: string; note: string }> = fromBundle.map((b) => ({
      id: b.id,
      title: b.title,
      note: b.conditionedNote || b.summary,
    }));
    for (const s of fromSuppressed) {
      if (!seen.has(s.title.trim().toLowerCase())) {
        merged.push(s);
      }
    }
    return merged;
  }, [vm.strengthsBundle.validatedYogasAndExchanges, layerA?.suppressed_or_cosmetic_yogas]);

  // Block 5: Challenges & Mitigating Factors
  const challengeRows = useMemo<InsightsComparisonRow[]>(() => {
    const planetary = vm.challengesBundle.planetaryChallenges.map((row) => {
      const theme = getPlanetColorTheme(row.planet);
      return {
        id: row.id,
        primary: row.subject,
        primarySubtext: 'Planetary Dignity / Friction',
        accentColor: theme.accent,
        mobileKeyFact: row.challengeDetail,
        cells: {
          shows: row.challengeDetail,
          mitigation: row.mitigatingInfluence,
        },
        statusText: row.status,
        statusTone: mitigationTone(row.status),
        insightSummary: row.insightText,
        verificationLabel: 'Verified' as const,
        astrologicalDetails: row.astrologicalDetails,
        exploreVideosUrl: buildExploreVideosUrl({
          profileId,
          lens: 'my_chart',
          category: 'planets',
        }),
        askCouncilUrl: buildAskCouncilUrl({
          profileId,
          prompt: `Explain ${row.subject} (${row.challengeDetail}) and its balancing context (${row.mitigatingInfluence}) in ${profileLabel}'s chart.`,
          entityRef: row.factRef || `challenge:${row.id}`,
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
                subjectSummary: `${row.challengeDetail} · Mitigation: ${row.mitigatingInfluence}`,
              }
            : null;
        })(),
      };
    });

    const doshas = vm.challengesBundle.doshasAndHiddenWeaknesses.map((row) => {
      const firstPlanet = row.involvedPlanets[0];
      const theme = firstPlanet ? getPlanetColorTheme(firstPlanet) : null;
      const suggested = (insightsBundle?.suggested_questions_by_id?.[row.id] || []).map((q) => ({
        label: q,
        url: buildAskCouncilUrl({
          profileId,
          prompt: q,
          entityRef: row.factRef || `challenge:${row.id}`,
          formationId: row.id,
        }),
      }));

      return {
        id: row.id,
        primary: row.title,
        primarySubtext:
          row.category === 'hidden_weakness' ? 'Subtle Chart Sensitivity' : 'Classical Pattern',
        accentColor: theme?.accent,
        mobileKeyFact: row.triggerDetail,
        cells: {
          shows: row.triggerDetail,
          mitigation: row.offset,
        },
        statusText: row.status,
        statusTone: mitigationTone(row.status),
        insightSummary: row.insightText,
        practicalGuidance: row.practicalSafeguard,
        verificationLabel:
          row.category === 'hidden_weakness' ? ('AI Investigated' as const) : ('Verified' as const),
        astrologicalDetails: row.astrologicalDetails,
        suggestedQuestions: suggested,
        exploreVideosUrl: buildExploreVideosUrl({
          profileId,
          lens: 'my_chart',
          category: row.category === 'hidden_weakness' ? 'special_placements' : 'yogas',
        }),
        askCouncilUrl: buildAskCouncilUrl({
          profileId,
          prompt: `Help me understand ${row.title} (${row.triggerDetail}) without fatalism, focusing on its offset (${row.offset}).`,
          entityRef: row.factRef || `challenge:${row.id}`,
          formationId: row.id,
        }),
        whatItMeans: (() => {
          const key = resolveNatalSubjectKey({
            factRef: row.factRef,
            fallbackPrefix: row.category === 'hidden_weakness' ? 'weakness' : 'dosha',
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

    return [...planetary, ...doshas];
  }, [
    vm.challengesBundle.planetaryChallenges,
    vm.challengesBundle.doshasAndHiddenWeaknesses,
    insightsBundle?.suggested_questions_by_id,
    profileId,
    profileLabel,
  ]);

  // Block 6: Distinctive Chart Patterns table
  const distinctiveRows = useMemo<InsightsComparisonRow[]>(() => {
    const rows: InsightsComparisonRow[] = [];

    for (const st of vm.distinctivePatterns.stelliums) {
      rows.push({
        id: st.id,
        primary: `Stellium in ${st.sign}`,
        primarySubtext: `${formatOrdinal(st.house)} House`,
        mobileKeyFact: st.planets.join(' + '),
        cells: {
          type: `${st.planets.length}-Planet Concentration`,
          detail: st.planets.join(' + '),
        },
        statusText: st.orbsSummary ? 'Tight Cluster' : 'Active',
        statusTone: 'sand',
        insightSummary: st.summary,
        verificationLabel: 'Verified',
        astrologicalDetails: st.astrologicalDetails,
        askCouncilUrl: buildAskCouncilUrl({
          profileId,
          prompt: `Explain the ${st.planets.length}-planet Stellium (${st.planets.join(', ')}) in ${st.sign} House ${st.house} for ${profileLabel}.`,
          entityRef: st.factRef || `stellium:${st.id}`,
          formationId: st.id,
        }),
        whatItMeans: (() => {
          const key = resolveNatalSubjectKey({
            factRef: st.factRef,
            fallbackPrefix: 'formation',
            formationId: st.id,
          });
          return key
            ? {
                canonicalSubjectKey: key,
                scope: 'natal' as const,
                temporalIntervalKey: 'natal',
                subjectLabel: `Stellium in ${st.sign} (H${st.house})`,
                subjectSummary: `${st.planets.join(' + ')} in ${st.sign} House ${st.house}`,
              }
            : null;
        })(),
      });
    }

    for (const gy of vm.distinctivePatterns.grahaYuddha) {
      rows.push({
        id: gy.id,
        primary: `Graha Yuddha: ${gy.planets.join(' vs ')}`,
        primarySubtext: `${gy.sign} · H${gy.house}`,
        mobileKeyFact: `${gy.orbDeg.toFixed(2)}° separation`,
        cells: {
          type: 'Planetary War',
          detail: `${gy.orbDeg.toFixed(2)}° in ${gy.sign} H${gy.house}`,
        },
        statusText: 'Close Conjunction',
        statusTone: 'clay',
        insightSummary: gy.summary,
        verificationLabel: 'Verified',
        astrologicalDetails: gy.astrologicalDetails,
        askCouncilUrl: buildAskCouncilUrl({
          profileId,
          prompt: `How does Graha Yuddha between ${gy.planets.join(' and ')} (${gy.orbDeg.toFixed(2)}° in ${gy.sign} H${gy.house}) work in ${profileLabel}'s chart?`,
          entityRef: gy.factRef || `graha_yuddha:${gy.id}`,
          formationId: gy.id,
        }),
        whatItMeans: (() => {
          const key = resolveNatalSubjectKey({
            factRef: gy.factRef,
            fallbackPrefix: 'formation',
            formationId: gy.id,
          });
          return key
            ? {
                canonicalSubjectKey: key,
                scope: 'natal' as const,
                temporalIntervalKey: 'natal',
                subjectLabel: `Graha Yuddha: ${gy.planets.join(' vs ')}`,
                subjectSummary: `${gy.orbDeg.toFixed(2)}° separation in ${gy.sign} House ${gy.house}`,
              }
            : null;
        })(),
      });
    }

    for (const ma of vm.distinctivePatterns.mutualAspects) {
      rows.push({
        id: ma.id,
        primary: `Mutual Aspect: ${ma.planets[0]} ↔ ${ma.planets[1]}`,
        primarySubtext: 'Samasaptaka Drishti',
        mobileKeyFact: `${ma.planets[0]} ↔ ${ma.planets[1]}`,
        cells: {
          type: 'Mutual 7th Aspect',
          detail: `${ma.planets[0]} and ${ma.planets[1]} exchange direct sight`,
        },
        statusText: 'Dialogue',
        statusTone: 'neutral',
        insightSummary: ma.summary,
        verificationLabel: 'Verified',
        astrologicalDetails: ma.astrologicalDetails,
        askCouncilUrl: buildAskCouncilUrl({
          profileId,
          prompt: `Interpret the mutual aspect between ${ma.planets[0]} and ${ma.planets[1]} in ${profileLabel}'s chart.`,
          entityRef: ma.factRef || `mutual_aspect:${ma.id}`,
          formationId: ma.id,
        }),
        whatItMeans: (() => {
          const key = resolveNatalSubjectKey({
            factRef: ma.factRef,
            fallbackPrefix: 'formation',
            formationId: ma.id,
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

    for (const sf of vm.distinctivePatterns.specialFormationsList) {
      rows.push({
        id: sf.id,
        primary: sf.title,
        primarySubtext: sf.involvedPlanets.join(' · ') || 'Special Pattern',
        mobileKeyFact: sf.involvedPlanets.join(', ') || sf.title,
        cells: {
          type: 'Special Formation',
          detail: sf.involvedPlanets.join(', ') || 'Chart-wide',
        },
        statusText: sf.verificationStatus === 'ai_investigated' ? 'Investigated' : 'Verified',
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
  }, [vm.distinctivePatterns, profileId, profileLabel]);

  const { ascendantSummary, coreTriadAndKarakas, d1Rankings, d9SnapshotAndMatrix, strengthsBundle } =
    vm;

  return (
    <div className="space-y-8">
      {/* =====================================================================
          BLOCK 1: ASCENDANT CONDITION & CORE KARAKAS (Warm Caramel #E9DDCA)
         ===================================================================== */}
      <section className="rounded-3xl bg-[#E9DDCA] border border-[#92775B]/25 p-4 sm:p-7 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#3D3830]/12 pb-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#7A634C]">
              Personal Chart Overview · {profileLabel}
            </p>
            <h2 className="font-cc-display text-2xl sm:text-3xl font-semibold text-[#3D3830] tracking-[-0.02em]">
              {ascendantSummary.sign} Ascendant · Lagnesh {ascendantSummary.lagnesh}
            </h2>
          </div>

          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5C5449]">
            {isAiHeroSynthesis ? (
              <>
                <Sparkles className="h-3.5 w-3.5 text-[#92775B]" />
                <span>AI Synthesis</span>
              </>
            ) : (
              <>
                <ShieldCheck className="h-3.5 w-3.5 text-[#35674C]" />
                <span>Verified</span>
              </>
            )}
          </span>
        </div>

        {/* Top 6 Cards: Ascendant, Moon, Sun, Atmakaraka, Amatyakaraka, Darakaraka */}
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-2.5">
          {coreTriadAndKarakas.triad.map((item) => (
            <div
              key={item.body}
              className="rounded-2xl bg-[#FDFBF7] border border-[#3D3830]/12 px-3.5 py-3 min-w-0"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#7A634C] truncate">
                  {item.body}
                </span>
                {item.isVargottama && (
                  <span className="text-[11px] font-semibold text-[#35674C] shrink-0">
                    Vargottama
                  </span>
                )}
              </div>
              <p className="font-cc-display text-lg font-semibold text-[#3D3830] mt-0.5 truncate">
                {item.sign}
              </p>
              <p className="text-xs text-[#5C5449] leading-snug">
                {item.nakshatra}
                {item.pada ? ` P${item.pada}` : ''} · D9 {item.d9Sign}
              </p>
            </div>
          ))}

          {featuredKarakas.map((k) => {
            const theme = getPlanetColorTheme(k.planet);
            return (
              <div
                key={k.code}
                className="rounded-2xl bg-[#FDFBF7] border border-[#3D3830]/12 px-3.5 py-3 min-w-0"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#7A634C] truncate">
                    {k.shortRole}
                  </span>
                  <span className="text-[11px] font-semibold text-[#8B8275] shrink-0">
                    {k.code}
                  </span>
                </div>
                <p className="font-cc-display text-lg font-semibold text-[#3D3830] mt-0.5 flex items-center gap-1.5 truncate">
                  <span
                    className="h-2 w-2 rounded-full shrink-0"
                    style={{ backgroundColor: theme.accent }}
                    aria-hidden="true"
                  />
                  <span className="truncate">{k.planet}</span>
                </p>
                <p className="text-xs text-[#5C5449] leading-snug">
                  D1 {k.d1Sign} H{k.d1House} · D9 {k.d9Sign}
                </p>
              </div>
            );
          })}
        </div>

        {/* Full-Width Ascendant Condition & Synthesis Card */}
        <div className="rounded-2xl bg-[#FDFBF7] border border-[#3D3830]/12 p-5 sm:p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-b border-[#3D3830]/10 pb-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#8B8275]">
                Lagna Degree
              </p>
              <p className="font-mono tabular-nums text-sm font-semibold text-[#3D3830] mt-0.5">
                {ascendantSummary.sign} {ascendantSummary.dms}
              </p>
              <p className="text-xs text-[#5C5449]">
                {ascendantSummary.nakshatra}
                {ascendantSummary.pada ? ` P${ascendantSummary.pada}` : ''}
              </p>
            </div>

            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#8B8275]">
                Lagnesh D1 → D9
              </p>
              <p className="text-sm font-semibold text-[#3D3830] mt-0.5">
                {ascendantSummary.lagnesh}
              </p>
              <p className="text-xs text-[#5C5449]">
                {ascendantSummary.d1State} → {ascendantSummary.d9State}
              </p>
            </div>

            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#8B8275]">
                Lagnesh Health
              </p>
              <p className="font-mono tabular-nums text-sm font-semibold text-[#35674C] mt-0.5">
                {ascendantSummary.lagneshHealthScore !== null
                  ? `${Math.round(ascendantSummary.lagneshHealthScore)}/100`
                  : 'Verified'}
              </p>
              <p className="text-xs text-[#5C5449]">
                {ascendantSummary.isVargottama
                  ? 'Vargottama Lagna'
                  : `D9 ${ascendantSummary.d9Sign}`}
              </p>
            </div>
          </div>

          <p className="text-base text-[#3D3830] leading-relaxed">
            {vm.chartAtAGlance}
          </p>

          <p className="text-base text-[#5C5449] leading-relaxed">
            {ascendantSummary.coreImplication}
          </p>

          {ascendantSummary.birthTimeSensitivityCaution && (
            <div className="rounded-xl border border-[#C0A36C]/45 bg-[#F5EBD6]/70 px-4 py-3 text-sm text-[#3D3830] flex items-start gap-2.5 leading-relaxed">
              <AlertTriangle className="h-4 w-4 text-[#7A5D28] shrink-0 mt-0.5" />
              <span>
                <strong className="font-semibold">Birth-Time Note: </strong>
                {ascendantSummary.birthTimeSensitivityCaution}
              </span>
            </div>
          )}

          {(() => {
            const videosLink = (
              <Link
                to={buildExploreVideosUrl({
                  profileId,
                  lens: 'my_chart',
                  category: 'ascendant',
                })}
                className={getObservatoryActionButtonClass({ role: 'videos', theme: 'ivory' })}
              >
                <PlayCircle
                  className={getObservatoryActionIconClass({ role: 'videos', theme: 'ivory' })}
                  aria-hidden="true"
                />
                <span>Explore Videos</span>
              </Link>
            );
            const askLink = (
              <Link
                to={buildAskCouncilUrl({
                  profileId,
                  prompt: `Give me an executive overview of ${profileLabel}'s ${ascendantSummary.sign} Ascendant, Lagnesh ${ascendantSummary.lagnesh}, core strengths, and priorities.`,
                  entityRef: ascendantSummary.factRef || 'ascendant:lagnesh',
                })}
                className={getObservatoryActionButtonClass({ role: 'council', theme: 'ivory' })}
              >
                <MessageSquare
                  className={getObservatoryActionIconClass({ role: 'council', theme: 'ivory' })}
                  aria-hidden="true"
                />
                <span>Ask Council</span>
              </Link>
            );
            const ascKey = resolveNatalSubjectKey({
              factRef: ascendantSummary.factRef || 'fact:ascendant',
            });
            if (ascKey && interpretationContext?.isVisible) {
              const lookupKey = makeSubjectLookupKey({
                canonicalSubjectKey: ascKey,
                scope: 'natal',
                temporalIntervalKey: 'natal',
              });
              return (
                <div className="pt-1 min-w-0">
                  <WhatItMeansBlock
                    profileId={interpretationContext.profileId}
                    chartVersion={interpretationContext.chartVersion}
                    conventionsHash={interpretationContext.conventionsHash}
                    canonicalSubjectKey={ascKey}
                    scope="natal"
                    temporalIntervalKey="natal"
                    subjectLabel={`${ascendantSummary.sign} Ascendant · Lagnesh ${ascendantSummary.lagnesh}`}
                    subjectSummary={`Lagna ${ascendantSummary.sign} ${ascendantSummary.dms} (${ascendantSummary.nakshatra}${ascendantSummary.pada ? ` P${ascendantSummary.pada}` : ''}), Lagnesh ${ascendantSummary.lagnesh} (${ascendantSummary.d1State} → ${ascendantSummary.d9State}), D9 ${ascendantSummary.d9Sign}`}
                    themeVariant="ivory"
                    creditCostLabel={formatWhatItMeansCostLabel({
                      policy: interpretationContext.policy,
                      isPreviewMode: interpretationContext.isPreviewMode,
                    })}
                    creditCost={interpretationContext.policy?.creditCost ?? null}
                    isAdminTestRun={Boolean(interpretationContext.policy?.isAdminTestRun)}
                    isPreviewMode={interpretationContext.isPreviewMode}
                    initialStatus={interpretationContext.itemsByKey[lookupKey] || null}
                    onStatusChange={interpretationContext.onStatusChange}
                    leadingAction={videosLink}
                    trailingAction={askLink}
                  />
                </div>
              );
            }
            return (
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                {videosLink}
                {askLink}
              </div>
            );
          })()}
        </div>
      </section>

      {/* =====================================================================
          CURRENT DASHA (Compact VimshottariDashaExplorer directly below Overview)
         ===================================================================== */}
      <section className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/14 p-4 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#7A634C]">
              Active Planetary Timing
            </p>
            <h2 className="font-cc-display text-2xl sm:text-3xl font-semibold text-[#3D3830]">
              Current Dasha
            </h2>
          </div>

          <Link
            to={
              profileId
                ? `/app/timing/dasha-tracker/${encodeURIComponent(profileId)}`
                : '/app/timing/dasha-tracker'
            }
            className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-[#7A634C] px-5 py-2.5 text-sm font-semibold text-[#FAF7F2] hover:bg-[#65513E] transition-colors whitespace-nowrap shrink-0"
          >
            <Layers className="h-4 w-4" />
            <span>Explore Full Dasha</span>
          </Link>
        </div>

        <VimshottariDashaExplorer
          variant="compact"
          chart={chart}
          profileId={profileId}
          profileName={profileLabel}
          birthDate={birthDate}
          chartVersion={chart.meta?.ayanamsha}
        />
      </section>

      {/* =====================================================================
          BLOCK 2: D1 VISUAL STRENGTH RANKINGS (Planetary Health + House Health)
         ===================================================================== */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Planetary Health Index */}
        <div className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/14 p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#7A634C]">
                  D1 Structural Balance · Highest to Lowest
                </p>
                <h3 className="font-cc-display text-2xl font-semibold text-[#3D3830]">
                  Planetary Health Index
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onSelectTab('planets')}
                className="min-h-[40px] inline-flex items-center gap-1 text-xs font-semibold text-[#7A634C] hover:text-[#3D3830] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>All Planets</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <p className="text-sm text-[#5C5449] leading-relaxed">
              Index (0–100) summarizes structural dignity, Shadbala/Ashtakavarga balance, and varga support — not empirical predictive probability.
            </p>

            <div className="space-y-3 pt-1">
              {d1Rankings.planetsRanked.map((row) => {
                const theme = getPlanetColorTheme(row.planet);
                const score = row.healthScore !== null ? Math.round(row.healthScore) : 50;
                return (
                  <div key={row.planet} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="font-semibold text-[#3D3830] flex items-center gap-2 min-w-0">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: theme.accent }}
                          aria-hidden="true"
                        />
                        <span>{row.planet}</span>
                        <span className="text-xs font-normal text-[#5C5449] truncate">
                          {row.sign} · H{row.house}
                        </span>
                      </span>
                      <span className="font-mono tabular-nums text-xs font-semibold text-[#3D3830] whitespace-nowrap shrink-0">
                        {row.healthScore !== null ? `${score}/100` : '—'}{' '}
                        <span className={bandToneClasses(row.band)}>· {row.band}</span>
                      </span>
                    </div>
                    <div className="h-3 w-full rounded-full bg-[#E9DDCA] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${Math.min(100, Math.max(5, score))}%`,
                          backgroundColor: theme.bar,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* D1 & D9 Reinforcement Snapshot for complete planetary context */}
          <div className="border-t border-[#3D3830]/12 pt-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#7A634C]">
                D1 → D9 Reinforcement
              </p>
              <button
                type="button"
                onClick={() => onSelectTab('navamsa')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#7A634C] hover:text-[#3D3830] cursor-pointer whitespace-nowrap"
              >
                <span>D9 Matrix</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>

            {reinforcedPlanets.length > 0 ? (
              <div className="space-y-2">
                {reinforcedPlanets.map((row) => {
                  const theme = getPlanetColorTheme(row.planet);
                  return (
                    <div
                      key={`phi-reinforce-${row.planet}`}
                      className="flex items-center justify-between gap-2 rounded-xl bg-[#FAF7F2] border border-[#3D3830]/10 px-3 py-2 text-xs"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className="h-2 w-2 rounded-full shrink-0"
                          style={{ backgroundColor: theme.accent }}
                          aria-hidden="true"
                        />
                        <span className="font-semibold text-[#3D3830]">{row.planet}</span>
                        <span className="text-[#5C5449] truncate">
                          {row.d1Sign} H{row.d1House} → D9 {row.d9Sign} ({row.d9Dignity})
                        </span>
                      </span>
                      <span className="font-semibold text-[#35674C] whitespace-nowrap shrink-0">
                        {row.shiftLabel}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-[#5C5449]">
                No single-planet Vargottama or D9 exaltation/own-sign shifts; support distributes steadily across D9 placements.
              </p>
            )}
          </div>
        </div>

        {/* House Health Index */}
        <div className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/14 p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#7A634C]">
                12 Bhavas · SAV &amp; KP Promise
              </p>
              <h3 className="font-cc-display text-2xl font-semibold text-[#3D3830]">
                House Health Index
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onSelectTab('houses')}
              className="min-h-[40px] inline-flex items-center gap-1 text-xs font-semibold text-[#7A634C] hover:text-[#3D3830] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>All Houses</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <p className="text-sm text-[#5C5449] leading-relaxed">
            Ranked by structural house promise, Sarvashtakavarga bindus, lord condition, and KP significator flow.
          </p>

          <div className="space-y-3 pt-1">
            {d1Rankings.housesRanked.map((h) => {
              const score = Math.round(h.score);
              const barColor =
                h.kpVerdict === 'supportive' || score >= 65
                  ? '#35674C'
                  : h.kpVerdict === 'obstructed' || h.kpVerdict === 'delayed' || score < 45
                  ? '#A45E50'
                  : '#C0A36C';

              return (
                <div key={h.house} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="font-semibold text-[#3D3830] truncate min-w-0">
                      H{h.house} · {h.domainLabel}
                    </span>
                    <span className="font-mono tabular-nums text-xs font-semibold text-[#3D3830] whitespace-nowrap shrink-0">
                      {score}/100 · {h.sav} SAV ·{' '}
                      <span className="capitalize text-[#5C5449]">{h.kpVerdict}</span>
                    </span>
                  </div>
                  <div className="h-3 w-full rounded-full bg-[#E9DDCA] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${Math.min(100, Math.max(5, score))}%`,
                        backgroundColor: barColor,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* =====================================================================
          BLOCK 3: D9 PLANETARY CONDITIONS & D1-D9 DIGNITY MATRIX (Warm Caramel #E9DDCA)
         ===================================================================== */}
      <section className="rounded-3xl bg-[#E9DDCA] border border-[#92775B]/25 p-4 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#7A634C]">
              Inner Navamsa Maturation · Classical Dignity Only
            </p>
            <h2 className="font-cc-display text-2xl sm:text-3xl font-semibold text-[#3D3830]">
              D9 Planetary Conditions &amp; D1–D9 Matrix
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onSelectTab('navamsa')}
            className="min-h-[44px] inline-flex items-center gap-1.5 rounded-full bg-[#7A634C] px-4 py-2 text-xs font-semibold text-[#FAF7F2] hover:bg-[#65513E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Open Navamsa Lens</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <p className="text-base text-[#3D3830] leading-relaxed">
          {d9SnapshotAndMatrix.navamsaSummary}
        </p>

        {/* Classical D9 Tier Snapshot (zero invented numeric D9 scores) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {d9SnapshotAndMatrix.d9GroupedOrder.map((group) => {
            const tone = d9TierTone(group.tier);
            const accentText =
              tone === 'olive'
                ? 'text-[#35674C]'
                : tone === 'clay'
                ? 'text-[#A45E50]'
                : 'text-[#7A5D28]';
            return (
              <div
                key={group.tier}
                className="rounded-2xl bg-[#FDFBF7] border border-[#3D3830]/12 px-4 py-3 space-y-1.5"
              >
                <p className={`text-xs font-semibold uppercase tracking-[0.1em] ${accentText}`}>
                  D9 {group.tier} ({group.rows.length})
                </p>
                <div className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-[#3D3830]">
                  {group.rows.map((r) => (
                    <span key={r.planet} className="font-medium">
                      {r.planet}
                      <span className="text-xs text-[#5C5449]">
                        {' '}
                        ({r.d9Sign}
                        {r.isVargottama ? ', Vargottama' : ''})
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Full D1 vs D9 Comparison Matrix */}
        <InsightsComparisonTable
          primaryHeader="Planet"
          statusHeader="D1 → D9 Shift"
          surfaceTone="caramel"
          columns={[
            { key: 'd1', label: 'D1 Rashi Placement' },
            { key: 'd9', label: 'D9 Navamsa Placement' },
          ]}
          rows={matrixRows}
          interpretationContext={interpretationContext}
        />
      </section>

      {/* =====================================================================
          BLOCK 4: YOUR CHART'S STRENGTHS (Sage Green #E8EFE3 / Deep Olive #35674C)
         ===================================================================== */}
      <section className="rounded-3xl bg-[#E8EFE3] border border-[#35674C]/24 p-4 sm:p-7 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#35674C]">
              Supportive Architecture &amp; Classical Combinations
            </p>
            <h2 className="font-cc-display text-2xl sm:text-3xl font-semibold text-[#35674C] flex items-center gap-2.5">
              <ShieldCheck className="h-6 w-6 shrink-0" />
              <span>Your Chart&apos;s Strengths</span>
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onSelectTab('strengths')}
            className="min-h-[44px] inline-flex items-center gap-1.5 rounded-full bg-[#35674C] px-4 py-2 text-xs font-semibold text-[#FAF7F2] hover:bg-[#28513B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Open Strengths Tab</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Factual Highlight Counter Strip (never labeled "rare") */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-2xl bg-[#FDFBF7] border border-[#35674C]/18 px-4 py-3">
            <p className="font-mono tabular-nums text-2xl font-semibold text-[#35674C]">
              {strengthsBundle.highlightCounters.d9ExaltationsCount}
            </p>
            <p className="text-xs font-medium text-[#3D3830] mt-0.5">D9 Exalted Placements</p>
          </div>
          <div className="rounded-2xl bg-[#FDFBF7] border border-[#35674C]/18 px-4 py-3">
            <p className="font-mono tabular-nums text-2xl font-semibold text-[#35674C]">
              {strengthsBundle.highlightCounters.vargottamaCount}
            </p>
            <p className="text-xs font-medium text-[#3D3830] mt-0.5">Vargottama Placements</p>
          </div>
          <div className="rounded-2xl bg-[#FDFBF7] border border-[#35674C]/18 px-4 py-3">
            <p className="font-mono tabular-nums text-2xl font-semibold text-[#35674C]">
              {strengthsBundle.highlightCounters.validatedYogasCount}
            </p>
            <p className="text-xs font-medium text-[#3D3830] mt-0.5">Validated Yogas</p>
          </div>
          <div className="rounded-2xl bg-[#FDFBF7] border border-[#35674C]/18 px-4 py-3">
            <p className="font-mono tabular-nums text-2xl font-semibold text-[#35674C]">
              {strengthsBundle.highlightCounters.specialFormationsCount}
            </p>
            <p className="text-xs font-medium text-[#3D3830] mt-0.5">Special Formations</p>
          </div>
        </div>

        {/* 4a. Validated Yogas, Parivartana Exchanges & Supportive Formations */}
        <div className="space-y-2.5">
          <h3 className="font-cc-display text-xl font-semibold text-[#35674C]">
            a. Validated Yogas, Parivartana Exchanges &amp; Supportive Formations
          </h3>
          <InsightsComparisonTable
            primaryHeader="Combination"
            statusHeader="Strength"
            surfaceTone="sage"
            columns={[
              { key: 'planets', label: 'Planets' },
              { key: 'basis', label: 'Domains & Basis' },
            ]}
            rows={activeYogasAndSupportRows}
            emptyMessage="This chart builds momentum through steady house lordships and Dasha pacing rather than dramatic Yoga stacks."
            interpretationContext={interpretationContext}
          />

          {conditionedStrengthItems.length > 0 && (
            <div className="rounded-2xl border border-[#35674C]/22 bg-[#FDFBF7] overflow-hidden">
              <button
                type="button"
                onClick={() => setShowConditionedYogas((prev) => !prev)}
                className="w-full min-h-[44px] px-4 py-3 flex items-center justify-between text-sm font-semibold text-[#35674C] hover:bg-[#F3F7F0] transition-colors cursor-pointer"
              >
                <span>
                  Secondary &amp; Conditioned Yogas ({conditionedStrengthItems.length})
                </span>
                {showConditionedYogas ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </button>
              {showConditionedYogas && (
                <div className="px-4 pb-4 pt-2 space-y-2 border-t border-[#35674C]/12">
                  {conditionedStrengthItems.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl bg-[#FAF7F2] border border-[#3D3830]/10 px-3.5 py-2.5"
                    >
                      <p className="font-semibold text-base text-[#3D3830]">{item.title}</p>
                      <p className="text-base text-[#5C5449] mt-0.5 leading-relaxed">
                        {item.note}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* 4b. D1 -> D9 Reinforcement Comparison */}
        {reinforcementRows.length > 0 && (
          <div className="space-y-2.5">
            <h3 className="font-cc-display text-xl font-semibold text-[#35674C]">
              b. D1 → D9 Reinforcement Comparison
            </h3>
            <InsightsComparisonTable
              primaryHeader="Planet"
              statusHeader="Reinforcement"
              surfaceTone="sage"
              columns={[
                { key: 'd1', label: 'D1 Rashi' },
                { key: 'd9', label: 'D9 Navamsa' },
              ]}
              rows={reinforcementRows}
              interpretationContext={interpretationContext}
            />
          </div>
        )}

        {/* 4c. Special Planetary Strengths */}
        <div className="space-y-2.5">
          <h3 className="font-cc-display text-xl font-semibold text-[#35674C]">
            c. Special Planetary Strengths
          </h3>
          <InsightsComparisonTable
            primaryHeader="Strength"
            statusHeader="Highlight"
            surfaceTone="sage"
            columns={[
              { key: 'planets', label: 'Planets' },
              { key: 'placement', label: 'Placement & Basis' },
            ]}
            rows={specialStrengthRows}
            emptyMessage="No single-planet exaltation or Vargottama peaks recorded; strength distributes through house lordships."
            interpretationContext={interpretationContext}
          />
        </div>
      </section>

      {/* =====================================================================
          BLOCK 5: YOUR CHART'S CHALLENGES & MITIGATING FACTORS (Soft Terracotta #F2E5DE)
         ===================================================================== */}
      <section className="rounded-3xl bg-[#F2E5DE] border border-[#A45E50]/26 p-4 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#A45E50]">
              Friction Signals Paired With Real Balancing Context
            </p>
            <h2 className="font-cc-display text-2xl sm:text-3xl font-semibold text-[#844539] flex items-center gap-2.5">
              <ShieldAlert className="h-6 w-6 shrink-0" />
              <span>Your Chart&apos;s Challenges &amp; Mitigating Factors</span>
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onSelectTab('challenges')}
            className="min-h-[44px] inline-flex items-center gap-1.5 rounded-full bg-[#A45E50] px-4 py-2 text-xs font-semibold text-[#FAF7F2] hover:bg-[#8B4D41] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Open Challenges Tab</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <InsightsComparisonTable
          primaryHeader="Condition"
          statusHeader="Status"
          surfaceTone="terracotta"
          columns={[
            { key: 'shows', label: 'What Shows in Chart' },
            { key: 'mitigation', label: 'Mitigating / Balancing Factor' },
          ]}
          rows={challengeRows}
          emptyMessage="No high-severity classical Doshas, planetary debilitations, or hidden vulnerabilities were flagged in this audit."
          interpretationContext={interpretationContext}
        />
      </section>

      {/* =====================================================================
          BLOCK 6: DISTINCTIVE CHART PATTERNS (Soft Parchment #FDFBF7)
         ===================================================================== */}
      <section className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/14 p-4 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#7A634C]">
              Dispositor Flow, Clusters, Special Points &amp; Domain Synthesis
            </p>
            <h2 className="font-cc-display text-2xl sm:text-3xl font-semibold text-[#3D3830]">
              Distinctive Chart Patterns
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onSelectTab('special_patterns')}
            className="min-h-[44px] inline-flex items-center gap-1.5 rounded-full border border-[#92775B]/40 bg-[#FAF7F2] px-4 py-2 text-xs font-semibold text-[#7A634C] hover:bg-[#E9DDCA]/55 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Explore Patterns Tab</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Dispositor Chain & Special Points Strip */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/12 p-4 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.11em] text-[#7A634C]">
              Dispositor Backbone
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
          </div>

          <div className="rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/12 p-4 space-y-2 text-base text-[#5C5449] leading-relaxed">
            <p className="text-xs font-semibold uppercase tracking-[0.11em] text-[#7A634C]">
              Classical Reference Points
            </p>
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
          </div>
        </div>

        {distinctiveRows.length > 0 && (
          <InsightsComparisonTable
            primaryHeader="Pattern"
            statusHeader="Signal"
            surfaceTone="parchment"
            columns={[
              { key: 'type', label: 'Type' },
              { key: 'detail', label: 'Planets & Placement' },
            ]}
            rows={distinctiveRows}
            interpretationContext={interpretationContext}
          />
        )}

        {/* Concise Life Area Summaries */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
          {[
            { label: 'Career', text: vm.distinctivePatterns.lifeAreaSummaries.career },
            { label: 'Wealth', text: vm.distinctivePatterns.lifeAreaSummaries.wealth },
            { label: 'Relationships', text: vm.distinctivePatterns.lifeAreaSummaries.relationships },
            { label: 'Mind & Resilience', text: vm.distinctivePatterns.lifeAreaSummaries.healthAndMind },
            { label: 'Growth & Relocation', text: vm.distinctivePatterns.lifeAreaSummaries.growthAndRelocation },
          ]
            .filter((x) => Boolean(x.text))
            .map((area) => (
              <div
                key={area.label}
                className="rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/10 p-4 space-y-1"
              >
                <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#7A634C]">
                  {area.label}
                </p>
                <p className="text-base text-[#3D3830] leading-relaxed">{area.text}</p>
              </div>
            ))}
        </div>

        {vm.finalSynthesis && (
          <div className="rounded-2xl bg-[#E9DDCA]/55 border border-[#92775B]/25 px-5 py-4 text-base text-[#3D3830] leading-relaxed">
            <strong className="text-[#3D3830]">Synthesis: </strong>
            {vm.finalSynthesis}
          </div>
        )}
      </section>
    </div>
  );
};

export default InsightsOverviewPanel;
