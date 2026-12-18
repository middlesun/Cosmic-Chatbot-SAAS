/**
 * CosmicCouncil Life Portrait — Whole-Chart Evidence Assembler
 *
 * ZERO `node:*` imports. Pure TypeScript compatible with Express & Cloudflare Workers.
 * Assembles deterministic Layer A, Vedic chart facts, triggered formula cartridges,
 * optional AnalyticalToolkitGateway outputs (`AT01–AT08`), and a clean optional
 * Natal Digest adapter (`OptionalNatalDigestInput`) without touching Initiative #1 files.
 *
 * Enforces NO arbitrary context-token caps: every relevant placement, varga contrast,
 * KP signal, Ashtakavarga, and triggered formula law is supplied cleanly.
 */

import type {
  LifePortraitCardSummary,
  LifePortraitDomainKey,
  LifePortraitDomainMeta,
} from '../../../lib/lifePortraitTypes';
import type { AnalyticalToolkitGateway } from '../analyticalToolkit/gateway';
import type { AnalyticalToolResponse } from '../analyticalToolkit/types';
import { isSnapshotPendingError } from '../analyticalToolkit/v2UpgradeBridge';
import type { CompiledChartData } from '../chartCompiler';
import {
  FORMULA_CARTRIDGE_META_BY_SLUG,
  FORMULA_CARTRIDGES_SEED,
  type VedicPromptSeed,
} from '../formulaCartridgesSeed';
import { getDignity } from '../jyotishMath';
import {
  extractVedicChartFacts,
  type ExtractedVedicChartFacts,
} from '../knowledgeProfileMatcher';
import {
  buildNatalTruthDossierLayerA,
  type NatalTruthDossierLayerA,
} from '../natalDossierDeterministic';
import { LIFE_PORTRAIT_DOMAINS } from './discoveryBlueprint';
import type { NatalDedupDocument, TemporalDedupDocument } from '../chartIntelligence/dedupTypes';
import { mapInquiryToHybridDomain } from '../chartIntelligence/domainMapping';
import { renderHybridMarkdown } from '../chartIntelligence/markdownRenderer';

/**
 * Clean optional adapter interface for future Natal Digest integration.
 * Intentionally decoupled from Initiative #1 files.
 */
export interface OptionalNatalDigestInput {
  digestVersion?: string;
  archetypeSummary?: string | null;
  coreThemes?: string[];
  domainHighlights?: Partial<Record<LifePortraitDomainKey, string[]>>;
  supportSignals?: string[];
  constraintSignals?: string[];
}

export interface TriggeredFormulaLaw {
  slug: string;
  canonicalKey: string;
  title: string;
  domains: string[];
  priority: number;
  promptBody: string;
}

export interface ToolkitDomainSummary {
  status: 'available' | 'pending' | 'unavailable';
  findings: string[];
  limitations: string[];
  evidenceRefs: string[];
}

export interface LifePortraitChartEvidenceBundle {
  profileId: string;
  profileLabel: string;
  chart: CompiledChartData;
  layerA: NatalTruthDossierLayerA;
  facts: ExtractedVedicChartFacts;
  triggerFlags: Set<string>;
  triggeredLaws: TriggeredFormulaLaw[];
  toolkitStatus: 'available' | 'pending' | 'unavailable' | 'not_requested';
  toolkitByTool: Record<string, ToolkitDomainSummary>;
  optionalDigest: OptionalNatalDigestInput | null;
  /** Optional Phase 3 Full Natal Hybrid .md sheet (Snapshot 044). */
  fullNatalMarkdown?: string | null;
  /** Optional Phase 3 per-chapter Domain Slice Hybrid .md sheets (K08 + K10 + T06–T08). */
  domainSliceMarkdownByKey?: Partial<Record<LifePortraitDomainKey, string>>;
  markdownSource?: 'snapshot_044' | null;
}

export interface LifePortraitSectionEvidencePacket {
  profileLabel: string;
  domainMeta: LifePortraitDomainMeta;
  card: LifePortraitCardSummary;
  topicPromptOverride: string | null;
  chartSummary: {
    ayanamsha: string;
    ascendant: NatalTruthDossierLayerA['ascendant_fact'];
    lagneshProfile: NatalTruthDossierLayerA['lagnesh_profile'];
    birthTimeSensitivity: NatalTruthDossierLayerA['birth_time_sensitivity'];
    currentDashaLabel: string | null;
    atmakaraka: string | null;
    archetypeLabel: string;
  };
  wholeChartPlanets: Array<{
    planet: string;
    sign: string;
    house: number;
    chalitHouse: number;
    degreeInSign: number;
    nakshatra: string;
    pada: number;
    nakshatraLord: string;
    signDispositor: string;
    dignity: string;
    d9Sign: string | null;
    d9House: number | null;
    d9Dignity: string | null;
    isRetrograde: boolean;
    isCombust: boolean;
    isVargottama: boolean;
    isNeechaBhanga: boolean;
    isGandanta: boolean;
    functionalRoles: string[];
    shadbalaVirupas: number | null;
    ashtakavargaBindusTotal: number | null;
    factRef: string;
  }>;
  houseLordships: NatalTruthDossierLayerA['house_lordships'];
  validatedYogas: NatalTruthDossierLayerA['validated_yogas'];
  suppressedYogas: NatalTruthDossierLayerA['suppressed_or_cosmetic_yogas'];
  doshasAndHiddenRisks: NatalTruthDossierLayerA['doshas_and_hidden_risks'];
  dispositorBackbone: NatalTruthDossierLayerA['command_hierarchy']['dispositor_backbone'];
  aspectsMatrix: NatalTruthDossierLayerA['aspects_matrix'];
  domainPreAudits: NatalTruthDossierLayerA['domain_pre_audits'];
  specialPoints: NatalTruthDossierLayerA['special_points_summary'];
  unresolvedContradictions: string[];
  karakaPlacements: NatalTruthDossierLayerA['karaka_placements'];
  vargaHighlights: {
    d2Hora: Array<{ planet: string; sign: string; house: number }>;
    d9Navamsa: Array<{ planet: string; sign: string; house: number; dignity: string }>;
    d10Dashamsha: Array<{ planet: string; sign: string; house: number }>;
  };
  kpSummary: {
    available: boolean;
    cusps: Array<{ house: number; sign: string; starLord: string; subLord: string }>;
    significators: Array<{ planet: string; signifiesHouses: number[]; starLord: string }>;
  };
  triggeredFormulaLaws: TriggeredFormulaLaw[];
  relevantFactIndex: Record<string, string>;
  toolkitInsights: ToolkitDomainSummary[];
  optionalDigestHighlights: string[];
  /** Optional Phase 3 Full Natal Hybrid .md sheet (Snapshot 044). */
  fullNatalMarkdown?: string | null;
  /** Optional Phase 3 per-chapter Domain Slice Hybrid .md sheet matching `domainMeta.key`. */
  domainSliceMarkdown?: string | null;
}

const DOMAIN_TO_FORMULA_DOMAINS: Record<LifePortraitDomainKey, string[]> = {
  life: ['universal', 'open', 'timing'],
  relationships: ['marriage', 'relationships', 'synastry', 'universal'],
  career: ['career', 'universal'],
  wealth: ['wealth', 'universal'],
  wellbeing: ['health', 'mental', 'remedies', 'universal'],
  evolution: ['spirituality', 'foreign', 'universal'],
};

const NODAL_PLANETS = new Set(['Rahu', 'Ketu']);

function detectChartTriggerFlags(
  layerA: NatalTruthDossierLayerA,
  facts: ExtractedVedicChartFacts
): Set<string> {
  const flags = new Set<string>(['universal']);
  const pFacts = layerA.planetary_facts || [];

  if (
    facts.neechaBhangaPlanets.size > 0 ||
    layerA.validated_yogas.some((y) => /neecha\s*bhanga/i.test(y.name))
  ) {
    flags.add('neecha_bhanga');
  }

  // D1 vs D9 dignity inversion
  const rankDig = (d: string): number => {
    const low = d.toLowerCase();
    if (low.includes('exalt')) return 5;
    if (low.includes('own') || low.includes('moola')) return 4;
    if (low.includes('friend')) return 3;
    if (low.includes('neutral')) return 2;
    if (low.includes('enemy')) return 1;
    if (low.includes('debil')) return 0;
    return 2;
  };
  for (const pf of pFacts) {
    const d9 = facts.d9Placements.find((d) => d.planet === pf.planet);
    if (d9 && typeof d9.signIndex === 'number') {
      const d9Dig = getDignity(pf.planet, d9.signIndex) || 'Neutral';
      if (Math.abs(rankDig(d9Dig) - rankDig(pf.dignity)) >= 2) {
        flags.add('d1_d9_inversion');
      }
    }
    if (pf.house !== pf.chalitHouse) {
      flags.add('chalit_shift');
    }
    if (pf.isGandanta) {
      flags.add('gandanta');
    }
    if (
      (pf.planet === 'Jupiter' && pf.house === 5) ||
      (pf.planet === 'Venus' && pf.house === 7) ||
      (pf.planet === 'Sun' && pf.house === 9) ||
      (pf.planet === 'Saturn' && pf.house === 8) ||
      (pf.planet === 'Mars' && pf.house === 3)
    ) {
      flags.add('karako_bhava_nashaya');
    }
  }

  if (
    layerA.validated_yogas.some((y) => /vipareeta|viparita/i.test(y.name)) ||
    pFacts.some((pf) => [6, 8, 12].includes(pf.house) && pf.functionalRoles.some((r) => /6|8|12/.test(r)))
  ) {
    flags.add('vipareeta');
    flags.add('functional_flip');
  }

  if (facts.planets.some((p) => p.name === 'Rahu' || p.name === 'Ketu')) {
    flags.add('nodal_focus');
  }

  if ((layerA.special_points_summary?.kendradhipati_notes?.length ?? 0) > 0) {
    flags.add('kendradhipati');
  }

  if (layerA.special_points_summary?.badhaka_note) {
    flags.add('badhaka');
  }

  if (
    layerA.birth_time_sensitivity.lagna_near_sandhi ||
    layerA.birth_time_sensitivity.d9_or_d10_boundary_risk
  ) {
    flags.add('asc_immature_or_sandhi');
    flags.add('dasha_sandhi');
  }

  if ((layerA.domain_pre_audits?.marriage?.friction_weights_0_100 ?? 0) > 30) {
    flags.add('7h_friction');
  }

  return flags;
}

function selectTriggeredFormulaLaws(triggerFlags: Set<string>): TriggeredFormulaLaw[] {
  const laws: TriggeredFormulaLaw[] = [];
  for (const seed of FORMULA_CARTRIDGES_SEED) {
    if (seed.category !== 'formula_cartridge') continue;
    const meta = FORMULA_CARTRIDGE_META_BY_SLUG[seed.slug];
    if (!meta) continue;
    const flagMatched =
      !meta.triggerFlags ||
      meta.triggerFlags.length === 0 ||
      meta.triggerFlags.some((f) => triggerFlags.has(f));
    if (!flagMatched) continue;
    laws.push({
      slug: seed.slug,
      canonicalKey: meta.canonicalKey,
      title: seed.display_name,
      domains: meta.domains,
      priority: meta.basePriority,
      promptBody: seed.prompt_body,
    });
  }
  return laws.sort((a, b) => b.priority - a.priority);
}

function summarizeToolkitResponse(res: AnalyticalToolResponse): ToolkitDomainSummary {
  if (!res.ok) {
    const pending = res.limitations.some((l) => /pending|asynchronously/i.test(l));
    return {
      status: pending ? 'pending' : 'unavailable',
      findings: [],
      limitations: res.limitations.slice(0, 4),
      evidenceRefs: [],
    };
  }
  const findings = (res.findings || [])
    .slice(0, 12)
    .map((f) => `${f.observation}: ${f.analyticalClaim}`)
    .filter((s) => s.length > 4);
  return {
    status: 'available',
    findings,
    limitations: (res.limitations || []).slice(0, 4),
    evidenceRefs: (res.verification?.evidenceIds || []).slice(0, 12),
  };
}

export async function assembleLifePortraitChartEvidence(params: {
  profileId: string;
  profileLabel: string;
  chart: CompiledChartData;
  actorUserId?: string;
  actorIsAdmin?: boolean;
  toolkitGateway?: AnalyticalToolkitGateway | null;
  optionalDigest?: OptionalNatalDigestInput | null;
  /** Optional Phase 3 Snapshot 044 Full Natal .md loader. */
  loadFullNatalMarkdown?: () => Promise<string | null>;
  /** Optional Phase 3 Snapshot 044 Natal Dedup Form A loader (for per-chapter Domain Slice .md). */
  loadNatalDedup?: () => Promise<NatalDedupDocument | null>;
  /** Optional Phase 3 Snapshot 044 Temporal Dedup Form A loader (for T06–T08 in Domain Slices). */
  loadTemporalDedup?: () => Promise<TemporalDedupDocument | null>;
  /** Optional pre-supplied Full Natal .md string (e.g., prototype/test fixture). */
  fullNatalMarkdown?: string | null;
  /** Optional pre-supplied per-chapter Domain Slice .md map (e.g., prototype/test fixture). */
  domainSliceMarkdownByKey?: Partial<Record<LifePortraitDomainKey, string>> | null;
}): Promise<LifePortraitChartEvidenceBundle> {
  const layerA = buildNatalTruthDossierLayerA(params.chart);
  const facts = extractVedicChartFacts(params.chart, layerA);
  const triggerFlags = detectChartTriggerFlags(layerA, facts);
  const triggeredLaws = selectTriggeredFormulaLaws(triggerFlags);

  const toolkitByTool: Record<string, ToolkitDomainSummary> = {};
  let toolkitStatus: LifePortraitChartEvidenceBundle['toolkitStatus'] = 'not_requested';

  if (params.toolkitGateway && params.actorUserId) {
    const toolsToQuery = [
      'getChartOverview',
      'getPlanetaryPositions',
      'getYogaInventory',
      'getDoshaInventory',
      'getDomainIntelligence',
      'getFunctionalDeliverability',
      'getCurrentPeriods',
      'getContradictoryEvidence',
    ] as const;

    let anyAvailable = false;
    let anyPending = false;

    for (const toolId of toolsToQuery) {
      try {
        const res = await params.toolkitGateway.executeTool({
          toolId,
          profileId: params.profileId,
          actorUserId: params.actorUserId,
          actorIsAdmin: Boolean(params.actorIsAdmin),
          retrievalDepth: 'R2',
          allowLazyV2Bridge: false,
        });
        const summary = summarizeToolkitResponse(res);
        toolkitByTool[toolId] = summary;
        if (summary.status === 'available') anyAvailable = true;
        if (summary.status === 'pending') anyPending = true;
      } catch (err) {
        if (isSnapshotPendingError(err)) {
          anyPending = true;
          toolkitByTool[toolId] = {
            status: 'pending',
            findings: [],
            limitations: [err.message],
            evidenceRefs: [],
          };
        } else {
          toolkitByTool[toolId] = {
            status: 'unavailable',
            findings: [],
            limitations: [err instanceof Error ? err.message : 'Toolkit query unavailable'],
            evidenceRefs: [],
          };
        }
      }
    }

    toolkitStatus = anyAvailable ? 'available' : anyPending ? 'pending' : 'unavailable';
  }

  let fullNatalMarkdown: string | null = params.fullNatalMarkdown ?? null;
  const domainSliceMarkdownByKey: Partial<Record<LifePortraitDomainKey, string>> = {
    ...(params.domainSliceMarkdownByKey ?? {}),
  };

  if (!fullNatalMarkdown && params.loadFullNatalMarkdown) {
    try {
      const loaded = await params.loadFullNatalMarkdown();
      if (typeof loaded === 'string' && loaded.trim().length > 0) {
        fullNatalMarkdown = loaded.trim();
      }
    } catch {
      fullNatalMarkdown = null;
    }
  }

  if (params.loadNatalDedup) {
    try {
      const natalDedup = await params.loadNatalDedup();
      if (
        natalDedup &&
        natalDedup.epistemicAndConventions?.schemaVersion === 'full_natal_intelligence.v1'
      ) {
        let temporalDedup: TemporalDedupDocument | null = null;
        if (params.loadTemporalDedup) {
          try {
            const loadedT = await params.loadTemporalDedup();
            if (
              loadedT &&
              loadedT.epistemicAndNatalReference?.schemaVersion === 'full_temporal_intelligence.v1'
            ) {
              temporalDedup = loadedT;
            }
          } catch {
            temporalDedup = null;
          }
        }

        if (!fullNatalMarkdown) {
          try {
            const fullRendered = renderHybridMarkdown(natalDedup, temporalDedup, {
              mode: 'full',
              profileLabel: params.profileLabel,
            });
            if (fullRendered.markdown.trim().length > 0) {
              fullNatalMarkdown = fullRendered.markdown.trim();
            }
          } catch {
            // Leave null cleanly
          }
        }

        for (const domMeta of LIFE_PORTRAIT_DOMAINS) {
          if (domainSliceMarkdownByKey[domMeta.key]) continue;
          const hybridDomain = mapInquiryToHybridDomain(domMeta.key, domMeta.navLabel, domMeta.editorialTitle);
          if (!hybridDomain) continue;
          try {
            const rendered = renderHybridMarkdown(natalDedup, temporalDedup, {
              mode: 'domain',
              domain: hybridDomain,
              profileLabel: params.profileLabel,
            });
            if (rendered.markdown.trim().length > 0) {
              domainSliceMarkdownByKey[domMeta.key] = rendered.markdown.trim();
            }
          } catch {
            // Skip failed chapter slice cleanly
          }
        }
      }
    } catch {
      // Soft fallback when Dedup Form A columns are null or unavailable
    }
  }

  const hasMarkdown = Boolean(fullNatalMarkdown || Object.keys(domainSliceMarkdownByKey).length > 0);

  return {
    profileId: params.profileId,
    profileLabel: params.profileLabel,
    chart: params.chart,
    layerA,
    facts,
    triggerFlags,
    triggeredLaws,
    toolkitStatus,
    toolkitByTool,
    optionalDigest: params.optionalDigest ?? null,
    ...(fullNatalMarkdown ? { fullNatalMarkdown } : {}),
    ...(Object.keys(domainSliceMarkdownByKey).length > 0 ? { domainSliceMarkdownByKey } : {}),
    markdownSource: hasMarkdown ? 'snapshot_044' : null,
  };
}

function extractVargaPlacements(
  chart: CompiledChartData,
  key: 'D2' | 'D9' | 'D10'
): Array<{ planet: string; sign: string; house: number; dignity: string }> {
  const varga = chart.vargas?.[key];
  if (!varga || !Array.isArray(varga.placements)) return [];
  return varga.placements.map((pl) => ({
    planet: String(pl.name || ''),
    sign: String(pl.sign || ''),
    house: Number(pl.house || 1),
    dignity:
      typeof pl.signIndex === 'number'
        ? getDignity(String(pl.name || ''), pl.signIndex) || 'Neutral'
        : 'Neutral',
  }));
}

export function buildSectionEvidencePacket(
  bundle: LifePortraitChartEvidenceBundle,
  domainMetaOrKey: LifePortraitDomainMeta | LifePortraitDomainKey,
  card: LifePortraitCardSummary,
  topicPromptOverride: string | null = null
): LifePortraitSectionEvidencePacket {
  const domainMeta =
    typeof domainMetaOrKey === 'string'
      ? LIFE_PORTRAIT_DOMAINS.find((d) => d.key === domainMetaOrKey) || LIFE_PORTRAIT_DOMAINS[0]
      : domainMetaOrKey;

  const { chart, layerA, facts } = bundle;
  const d9List = extractVargaPlacements(chart, 'D9');
  const d9Map = new Map(d9List.map((p) => [p.planet.toLowerCase(), p]));

  const wholeChartPlanets = (layerA.planetary_facts || []).map((pf) => {
    const d9 = d9Map.get(pf.planet.toLowerCase());
    const isNode = NODAL_PLANETS.has(pf.planet);
    return {
      planet: pf.planet,
      sign: pf.sign,
      house: pf.house,
      chalitHouse: pf.chalitHouse,
      degreeInSign: pf.degreeInSign,
      nakshatra: pf.nakshatra,
      pada: pf.pada,
      nakshatraLord: pf.nakshatraLord,
      signDispositor: pf.signDispositor,
      dignity: pf.dignity,
      d9Sign: d9?.sign ?? null,
      d9House: d9?.house ?? null,
      d9Dignity: d9?.dignity ?? null,
      isRetrograde: pf.isRetrograde,
      isCombust: pf.isCombust,
      isVargottama: pf.isVargottama,
      isNeechaBhanga: pf.isNeechaBhanga,
      isGandanta: pf.isGandanta,
      functionalRoles: pf.functionalRoles,
      // Strict invariant: Rahu/Ketu always remain null for classical 7-planet Shadbala/AV
      shadbalaVirupas: isNode ? null : pf.shadbalaVirupas,
      ashtakavargaBindusTotal: isNode ? null : pf.ashtakavargaBindusTotal,
      factRef: pf.factRef,
    };
  });

  const allowedFormulaDomains = new Set(DOMAIN_TO_FORMULA_DOMAINS[domainMeta.key]);
  const domainLaws = bundle.triggeredLaws.filter((law) =>
    law.domains.some((d) => allowedFormulaDomains.has(d))
  );

  // Supply complete relevant fact_index without artificial truncation
  const relevantFactIndex: Record<string, string> = { ...(layerA.fact_index || {}) };

  const toolkitInsights = Object.values(bundle.toolkitByTool).filter(
    (item) => item.status === 'available' && item.findings.length > 0
  );

  const optionalDigestHighlights: string[] = [];
  if (bundle.optionalDigest) {
    if (bundle.optionalDigest.archetypeSummary) {
      optionalDigestHighlights.push(bundle.optionalDigest.archetypeSummary);
    }
    const domSpecific = bundle.optionalDigest.domainHighlights?.[domainMeta.key] || [];
    optionalDigestHighlights.push(...domSpecific);
    if (bundle.optionalDigest.coreThemes?.length) {
      optionalDigestHighlights.push(...bundle.optionalDigest.coreThemes);
    }
  }

  return {
    profileLabel: bundle.profileLabel,
    domainMeta,
    card,
    topicPromptOverride,
    chartSummary: {
      ayanamsha: chart.meta?.ayanamsha || 'Lahiri (Chitrapaksha)',
      ascendant: layerA.ascendant_fact,
      lagneshProfile: layerA.lagnesh_profile,
      birthTimeSensitivity: layerA.birth_time_sensitivity,
      currentDashaLabel: facts.currentDashaLabel,
      atmakaraka: facts.atmakaraka,
      archetypeLabel: layerA.snapshot_scores.chart_archetype_label,
    },
    wholeChartPlanets,
    houseLordships: layerA.house_lordships,
    validatedYogas: layerA.validated_yogas,
    suppressedYogas: layerA.suppressed_or_cosmetic_yogas,
    doshasAndHiddenRisks: layerA.doshas_and_hidden_risks,
    dispositorBackbone: layerA.command_hierarchy.dispositor_backbone,
    aspectsMatrix: layerA.aspects_matrix,
    domainPreAudits: layerA.domain_pre_audits,
    specialPoints: layerA.special_points_summary,
    unresolvedContradictions: layerA.unresolved_contradictions,
    karakaPlacements: layerA.karaka_placements,
    vargaHighlights: {
      d2Hora: extractVargaPlacements(chart, 'D2').map(({ planet, sign, house }) => ({
        planet,
        sign,
        house,
      })),
      d9Navamsa: d9List,
      d10Dashamsha: extractVargaPlacements(chart, 'D10').map(({ planet, sign, house }) => ({
        planet,
        sign,
        house,
      })),
    },
    kpSummary: {
      available: Boolean(chart.kp?.cusps?.length),
      cusps: (chart.kp?.cusps || []).map((c) => ({
        house: c.house,
        sign: c.sign,
        starLord: c.starLord,
        subLord: c.subLord,
      })),
      significators: (chart.kp?.significators || []).map((s) => ({
        planet: s.planet,
        signifiesHouses: s.signifiesHouses,
        starLord: s.starLord,
      })),
    },
    triggeredFormulaLaws: domainLaws,
    relevantFactIndex,
    toolkitInsights,
    optionalDigestHighlights,
    ...(bundle.fullNatalMarkdown ? { fullNatalMarkdown: bundle.fullNatalMarkdown } : {}),
    ...(bundle.domainSliceMarkdownByKey?.[domainMeta.key]
      ? { domainSliceMarkdown: bundle.domainSliceMarkdownByKey[domainMeta.key] }
      : {}),
  };
}
