/**
 * CosmicCouncil Analytical Toolkit Gateway — Canonical Registered Tool Identifiers (82 Interfaces)
 *
 * Shared compile-time union & runtime guard preventing unregistered tool invocations
 * across all consumers (Orchestration, Reports, Diagnostics, Tests).
 *
 * Pure TypeScript / Web-standard module (ZERO `node:*` imports; Cloudflare Workers safe).
 */

export const REGISTERED_ANALYTICAL_TOOL_IDS = [
  // AT01 — Chart & Evidence Retrieval Tools (10)
  'getChartOverview',
  'getPlanetaryPositions',
  'getHousePositions',
  'getDivisionalChart',
  'getClassicalCalculations',
  'getStellarData',
  'getKPData',
  'getEvidence',
  'getEvidenceLineage',
  'getChartReliability',

  // AT02 — Planetary & House Intelligence Tools (10)
  'getPlanetaryState',
  'getPlanetaryHealth',
  'comparePlanetaryStates',
  'rankPlanets',
  'getPlanetaryAuthority',
  'getAscendantHealth',
  'getNodalCondition',
  'getHouseIntelligence',
  'compareHouses',
  'getHouseLordDeliverability',

  // AT03 — Yoga, Dosha & Configuration Tools (10)
  'getYogaInventory',
  'getYogaIntelligence',
  'getDoshaInventory',
  'getDoshaIntelligence',
  'rankConfigurations',
  'getConfigurationParticipants',
  'getConfigurationModifications',
  'getConfigurationClusters',
  'getConfigurationDeliverability',
  'getConfigurationActivation',

  // AT04 — Relational, Dependency & Conflict Tools (10)
  'getPlanetaryRelationships',
  'getDispositorNetwork',
  'getDependencyPath',
  'getStructuralDominance',
  'getInfluenceFootprint',
  'getStructuralBottlenecks',
  'getStructuralResilience',
  'getInteractionLedger',
  'getConflictIntelligence',
  'getNatalStructuralSignature',

  // AT05 — Functional Deliverability & Life-Domain Tools (9)
  'getDomainIntelligence',
  'getFunctionalPathways',
  'getFunctionalDeliverability',
  'getDomainSupport',
  'getDomainConstraints',
  'getAlternativePathways',
  'compareDomains',
  'getCrossDomainRelationships',
  'getDomainMatrix',

  // AT06 — Timing, Period, Transit & Activation Tools (14)
  'getCurrentPeriods',
  'getPeriodLordIntelligence',
  'getPeriodInteractions',
  'getTransitIntelligence',
  'getTransitEpisodes',
  'getTemporalActivation',
  'getDynamicDomainProfile',
  'getLifePhases',
  'getTimingConvergence',
  'findCandidateWindows',
  'compareTimingWindows',
  'getPursuitAlignment',
  'findPersonalisedMuhurta',
  'getTemporalRobustness',

  // AT07 — Methodological Investigation Tools (9)
  'investigateParashari',
  'investigateDivisional',
  'investigateNakshatra',
  'investigateKP',
  'investigateJaimini',
  'investigateAshtakavarga',
  'investigateClassicalRules',
  'investigateStructural',
  'investigateMultiMethod',

  // AT08 — Adjudication, Reflection, Sensitivity & Historical Tools (10)
  'auditEvidence',
  'compareHypotheses',
  'challengeConclusion',
  'getContradictoryEvidence',
  'testSensitivity',
  'reconstructHistoricalState',
  'getHistoricalAnchors',
  'compareHistoricalPatterns',
  'getPreviousInvestigations',
  'refineInvestigation',
] as const;

export type RegisteredAnalyticalToolId = (typeof REGISTERED_ANALYTICAL_TOOL_IDS)[number];

const REGISTERED_TOOL_ID_SET: ReadonlySet<string> = new Set<string>(
  REGISTERED_ANALYTICAL_TOOL_IDS
);

export function isRegisteredAnalyticalToolId(toolId: string): toolId is RegisteredAnalyticalToolId {
  return REGISTERED_TOOL_ID_SET.has(toolId);
}
