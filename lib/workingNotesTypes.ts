/**
 * CosmicCouncil — Working Notes Generator Shared Contracts & Hierarchical Digest Catalog
 *
 * Pure TypeScript / Web-standard module (ZERO `node:*` imports, ZERO secrets).
 * Shared safely across Admin UI and server/Worker routes.
 */

export type WorkingNoteScopeClassification = 'natal_only' | 'timing_dependent';

export type WorkingNoteDigestKind = 'natal' | 'timing';

export type WorkingNoteRunKind = 'experimental' | 'production';

export type WorkingNoteChartSourceKind = 'db_profile' | 'fixture' | 'uploaded_digest';

export type WorkingNoteRunStatus = 'running' | 'completed' | 'failed' | 'aborted';

export type WorkingNoteHouseFrame = 'whole_sign' | 'sripati' | 'placidus';

export interface DigestSubModuleDescriptor {
  /** Exact property key on the parent digest block (verbatim from analyticalDigestTypes.ts). */
  key: string;
  /** Canonical path, e.g. `natal.classicalDossier.planetsAll9`. */
  path: string;
  label: string;
  description: string;
}

export interface DigestBlockDescriptor {
  digestKind: WorkingNoteDigestKind;
  /** Exact top-level property key on NatalAnalyticalDigest or TimingAnalyticalDigest. */
  key: string;
  /** Canonical path, e.g. `natal.classicalDossier`. */
  path: string;
  label: string;
  description: string;
  /** Always-present structural metadata keys preserved when sub-modules are picked cleanly. */
  metadataKeys?: readonly string[];
  subModules: readonly DigestSubModuleDescriptor[];
}

export interface DigestCatalogGroup {
  digestKind: WorkingNoteDigestKind;
  path: 'natal' | 'timing';
  label: string;
  description: string;
  blocks: readonly DigestBlockDescriptor[];
}

export interface DigestSelectionNode {
  path: string;
  digestKind: WorkingNoteDigestKind;
  blockKey: string | null;
  subModuleKey: string | null;
}

export interface WorkingNoteSourceSpec {
  /** Canonical hierarchical selection paths (`natal`, `natal.classicalDossier`, `natal.classicalDossier.planetsAll9`, etc.). */
  selectedPaths: string[];
  /** Optional toggle to include block-level `availability` / status flags when selecting sub-modules (default: true). */
  includeAvailabilityFlags?: boolean;
}

export type WorkingNoteReasoningEffort = 'low' | 'medium' | 'high';

export type WorkingNoteExecutionOutcome =
  | 'completed'
  | 'truncated'
  | 'reasoning_exhausted'
  | 'empty_output'
  | 'failed'
  | 'aborted';

export interface WorkingNoteExecutionTelemetry {
  schemaVersion: 'working_note_execution_telemetry.1.0';
  outcomeClassification: WorkingNoteExecutionOutcome;
  usableAsWorkingNote: boolean;
  truncated: boolean;
  finishReason: string | null;
  nativeFinishReason: string | null;
  reasoningTokens: number | null;
  reasoningChars: number;
  visibleOutputChars: number;
  promptTokens: number;
  completionTokens: number;
  reasoningRequested: Record<string, unknown> | null;
  reasoningFallbackApplied: boolean;
  reasoningFallbackReason: string | null;
  providerTelemetryMissing: boolean;
}

export interface LensModelParams {
  temperature?: number;
  maxTokens?: number;
  disableReasoning?: boolean;
  reasoningEffort?: WorkingNoteReasoningEffort;
}

export interface LensVersionSnapshot {
  version: number;
  name: string;
  description: string;
  scope_classification: WorkingNoteScopeClassification;
  source_spec_json: WorkingNoteSourceSpec;
  system_prompt: string;
  user_prompt_template: string;
  model_id: string | null;
  model_params_json: LensModelParams;
  archived_at: string;
}

export interface AnalyticalLensRecord {
  id: string;
  slug: string;
  name: string;
  description: string;
  scope_classification: WorkingNoteScopeClassification;
  source_spec_json: WorkingNoteSourceSpec;
  system_prompt: string;
  user_prompt_template: string;
  model_id: string | null;
  model_params_json: LensModelParams;
  is_active: boolean;
  sort_order: number;
  version: number;
  previous_versions: LensVersionSnapshot[];
  updated_by?: string | null;
  created_at: string;
  updated_at: string;
}

export interface WorkingNoteRunRecord {
  id: string;
  run_kind: WorkingNoteRunKind;
  collection_run_id: string | null;
  lens_id: string | null;
  lens_slug: string;
  lens_name: string;
  lens_version: number;
  chart_source_kind: WorkingNoteChartSourceKind;
  profile_id: string | null;
  fixture_key: string | null;
  chart_label: string;
  scope_classification: WorkingNoteScopeClassification;
  target_date_iso: string | null;
  house_frame: WorkingNoteHouseFrame | string | null;
  engine_bundle_version: string | null;
  digest_schema_version: string | null;
  evidence_origin: string | null;
  natal_cache_identity_hash: string | null;
  temporal_cache_identity_hash: string | null;
  source_spec_hash: string | null;
  assembled_source_hash: string | null;
  assembled_source_bytes: number;
  estimated_input_tokens: number;
  status: WorkingNoteRunStatus;
  model_used: string | null;
  prompt_snapshot_json: Record<string, unknown>;
  output_markdown: string;
  tokens_in: number;
  tokens_out: number;
  actual_cost_usd: number | null;
  latency_ms: number;
  error_message: string | null;
  created_by?: string | null;
  created_at: string;
  completed_at: string | null;
}

export interface MandatoryEpistemicHeader {
  schemaVersion: 'working_note_epistemic_header.1.0';
  digestSchemaVersions: {
    natal: string | null;
    timing: string | null;
  };
  identity: {
    profileId: string | null;
    profileName: string | null;
    birthDate: string | null;
    birthTime: string | null;
    birthTimePrecision: string | null;
    birthTimeUncertaintyMinutes: number | null;
    ianaTimezone: string | null;
  };
  temporalTarget: {
    referenceDateIso: string;
    targetUtcIso: string | null;
    ianaTimezone: string | null;
  } | null;
  conventions: {
    tradition: 'vedic_sidereal';
    ayanamsa: string | null;
    ayanamsaDegrees: number | null;
    nodeConvention: string | null;
    primaryHouseSystem: string | null;
    supportedHouseFrames: string[];
  };
  provenance: {
    natalEvidenceOrigin: string | null;
    bridgeStatus: string | null;
    canonicalStrengthStatus: string | null;
    timingEvidenceOrigin: string | null;
    ephemerisProvenance: string | null;
    precisionClass: string | null;
    omissionCount: number;
    omissionHighlights: string[];
  };
  epistemicLocks: {
    compositeAuthorized: false;
    canonicalEventProbability: null;
    empiricalStatus: 'not_validated' | string;
    rahuKetuShadbalaBavStrictlyNull: true;
    nonSubtractionEnforced: true;
    scalarPdaProductBlocked: true;
  };
}

export interface AssembledSectionStat {
  path: string;
  digestKind: WorkingNoteDigestKind | 'epistemic_header';
  label: string;
  bytes: number;
  estimatedTokens: number;
  present: boolean;
}

export interface AssembledSourceResult {
  scopeClassification: WorkingNoteScopeClassification;
  normalizedSourceSpec: WorkingNoteSourceSpec;
  resolvedNodes: DigestSelectionNode[];
  ignoredInvalidPaths: string[];
  missingRequestedPaths: string[];
  mandatoryEpistemicHeader: MandatoryEpistemicHeader;
  payloadObject: Record<string, unknown>;
  compactJson: string;
  assembledSourceBytes: number;
  estimatedInputTokens: number;
  sourceSpecHash: string;
  assembledSourceHash: string;
  perSectionStats: AssembledSectionStat[];
}

// ============================================================================
// Authoritative Hierarchical Digest Source Catalog
// Mapped verbatim from `NatalAnalyticalDigest` (8 blocks) & `TimingAnalyticalDigest` (7 blocks)
// ============================================================================

export const DIGEST_SOURCE_CATALOG: readonly DigestCatalogGroup[] = [
  {
    digestKind: 'natal',
    path: 'natal',
    label: 'Natal Analytical Digest',
    description:
      'Complete deterministic birth-chart foundation across classical parity, K01–K08, Q01–Q08, and Natal K10 adjudication.',
    blocks: [
      {
        digestKind: 'natal',
        key: 'epistemicFoundation',
        path: 'natal.epistemicFoundation',
        label: 'Epistemic Foundation',
        description:
          'Birth identity, calculation conventions, provenance, birth-time/boundary sensitivity (Q08), and structured omissions.',
        subModules: [
          {
            key: 'identity',
            path: 'natal.epistemicFoundation.identity',
            label: 'Identity & Coordinates',
            description: 'Profile identity, UTC/JD, IANA timezone, coordinates, and birth-time precision.',
          },
          {
            key: 'traditionAndConventions',
            path: 'natal.epistemicFoundation.traditionAndConventions',
            label: 'Tradition & Conventions',
            description: 'Vedic Sidereal ayanamsa, True/Mean node convention, and house frames.',
          },
          {
            key: 'provenance',
            path: 'natal.epistemicFoundation.provenance',
            label: 'Provenance & Completeness',
            description: 'Bridge status, canonical strength tier, and dataset completeness summary.',
          },
          {
            key: 'birthTimeAndBoundarySensitivity',
            path: 'natal.epistemicFoundation.birthTimeAndBoundarySensitivity',
            label: 'Birth-Time & Sandhi Sensitivity',
            description: 'Boundary sensitivity map, Q08/K06 scenarios, robust core buckets, and Lagna condition.',
          },
          {
            key: 'omissionsAndLimitations',
            path: 'natal.epistemicFoundation.omissionsAndLimitations',
            label: 'Omissions & Limitations',
            description: 'Structured omissions ledger, bridge caveats, and analytical limitations.',
          },
          {
            key: 'epistemicLocks',
            path: 'natal.epistemicFoundation.epistemicLocks',
            label: 'Epistemic Locks',
            description: 'Hard non-negotiable epistemic guards (`compositeAuthorized: false`, etc.).',
          },
        ],
      },
      {
        digestKind: 'natal',
        key: 'classicalDossier',
        path: 'natal.classicalDossier',
        label: 'Classical Dossier',
        description:
          'Classical Jyotish foundations: Ascendant, all 9 Grahas, all 12 Houses, Ashtakavarga, Vargas, KP, Jaimini, and Vimshottari.',
        metadataKeys: ['availability'],
        subModules: [
          {
            key: 'ascendant',
            path: 'natal.classicalDossier.ascendant',
            label: 'Ascendant',
            description: 'D1 Lagna, D9 Navamsa, Bhava Chalit, KP Cusp 1, Western Ascendant, and special flags.',
          },
          {
            key: 'planetsAll9',
            path: 'natal.classicalDossier.planetsAll9',
            label: 'All 9 Planets',
            description: 'D1/D9/KP/Chalit placements, avasthas, Shadbala (null for nodes), BAV, and Vimshopaka.',
          },
          {
            key: 'housesAll12',
            path: 'natal.classicalDossier.housesAll12',
            label: 'All 12 Houses',
            description: 'Whole Sign, Sripati Chalit, KP Placidus, Bhavabala, SAV bindus, and aspects received.',
          },
          {
            key: 'ashtakavarga',
            path: 'natal.classicalDossier.ashtakavarga',
            label: 'Ashtakavarga',
            description: 'SAV by sign, 7-planet BAV (zero nodes), and Trikona Shodhana / Pinda reductions.',
          },
          {
            key: 'vargas',
            path: 'natal.classicalDossier.vargas',
            label: 'Divisional Charts (Vargas)',
            description: 'Available D1–D60 divisions, cross-varga consistency, Vimshopaka, and Pushkara Navamsha.',
          },
          {
            key: 'kpSystem',
            path: 'natal.classicalDossier.kpSystem',
            label: 'KP System',
            description: '12 KP cusps, planet/house significators, ruling planets, and Fortuna.',
          },
          {
            key: 'jaimini',
            path: 'natal.classicalDossier.jaimini',
            label: 'Jaimini',
            description: 'Chara Karakas, Arudha Padas, Upapada, Atmakaraka Navamsa, Argala, and Rasi Drishti.',
          },
          {
            key: 'vimshottariTimeline',
            path: 'natal.classicalDossier.vimshottariTimeline',
            label: 'Vimshottari Timeline',
            description: 'Birth balance and full natal Mahadasha/Antardasha timeline summary.',
          },
          {
            key: 'structuralSummaries',
            path: 'natal.classicalDossier.structuralSummaries',
            label: 'Classical Structural Summaries',
            description: 'Elemental/modality balance, Western telemetry, and special points.',
          },
        ],
      },
      {
        digestKind: 'natal',
        key: 'planetaryIntelligence',
        path: 'natal.planetaryIntelligence',
        label: 'Planetary Intelligence',
        description:
          'Per-planet synthesized K03/Q04 authority, Q02/Q07 operating health, K05 modifications, and K08 deliverability.',
        subModules: [
          {
            key: 'byPlanet',
            path: 'natal.planetaryIntelligence.byPlanet',
            label: 'All 9 Graha Dossiers',
            description: 'Per-planet authority vectors, trust ceilings, modifications, and responsibility profiles.',
          },
          {
            key: 'summaryNotes',
            path: 'natal.planetaryIntelligence.summaryNotes',
            label: 'Planetary Summary Notes',
            description: 'Cross-planet diagnostic summary notes and node isolation disclosures.',
          },
        ],
      },
      {
        digestKind: 'natal',
        key: 'structuralAndRelational',
        path: 'natal.structuralAndRelational',
        label: 'Structural & Relational Intelligence (K04 + K06)',
        description:
          'Dispositor architecture, authority concentration, NIG connectivity, dependencies, bottlenecks, resilience, and emergent patterns.',
        metadataKeys: ['availability'],
        subModules: [
          {
            key: 'dispositorArchitecture',
            path: 'natal.structuralAndRelational.dispositorArchitecture',
            label: 'Dispositor Architecture',
            description: 'Chains, terminal basins, Parivartana exchanges, Tarjan cores, and structural deductions.',
          },
          {
            key: 'authorityConcentrationS02',
            path: 'natal.structuralAndRelational.authorityConcentrationS02',
            label: 'Authority Concentration (S02)',
            description: 'Single-planet or axis authority concentration metrics.',
          },
          {
            key: 'panchadhaMaitri',
            path: 'natal.structuralAndRelational.panchadhaMaitri',
            label: 'Panchadha Maitri',
            description: 'Compound five-fold planetary relationships.',
          },
          {
            key: 'grahaDrishtiAndConjunctions',
            path: 'natal.structuralAndRelational.grahaDrishtiAndConjunctions',
            label: 'Aspects, Conjunctions & NIG Summary',
            description: 'Aspect edges, tight conjunctions, NIG topology counts, and P08 footprints.',
          },
          {
            key: 'criticalDependenciesS03',
            path: 'natal.structuralAndRelational.criticalDependenciesS03',
            label: 'Critical Dependencies (S03)',
            description: 'Load-bearing planetary and house dependency chains.',
          },
          {
            key: 'bottlenecksS04',
            path: 'natal.structuralAndRelational.bottlenecksS04',
            label: 'Structural Bottlenecks (S04)',
            description: 'Chokepoints constraining chart expression.',
          },
          {
            key: 'resilienceAndRedundancyS05S06',
            path: 'natal.structuralAndRelational.resilienceAndRedundancyS05S06',
            label: 'Resilience & Redundancy (S05–S06)',
            description: 'Domain resilience scores and alternate redundancy pathways.',
          },
          {
            key: 'foundationalIntegrityS07',
            path: 'natal.structuralAndRelational.foundationalIntegrityS07',
            label: 'Foundational Integrity (S07)',
            description: 'Core structural stability assessment.',
          },
          {
            key: 'houseArchitectureS08',
            path: 'natal.structuralAndRelational.houseArchitectureS08',
            label: 'House Architecture (S08)',
            description: 'House structural records and interconnection matrix summary.',
          },
          {
            key: 'reinforcementsAndConstraintsS10S11',
            path: 'natal.structuralAndRelational.reinforcementsAndConstraintsS10S11',
            label: 'Reinforcements & Constraints (S10–S11)',
            description: 'Separated structural reinforcements and structural constraints.',
          },
          {
            key: 'balanceAndPolarisationS12',
            path: 'natal.structuralAndRelational.balanceAndPolarisationS12',
            label: 'Balance & Polarisation (S12)',
            description: 'Chart-wide distribution and axis polarisation findings.',
          },
          {
            key: 'crossVargaArchitectureS13',
            path: 'natal.structuralAndRelational.crossVargaArchitectureS13',
            label: 'Cross-Varga Architecture (S13)',
            description: 'Divisional structural coherence and shifts.',
          },
          {
            key: 'lifeDomainInterdependenceS14',
            path: 'natal.structuralAndRelational.lifeDomainInterdependenceS14',
            label: 'Life Domain Interdependence (S14)',
            description: 'Coupling across life domains.',
          },
          {
            key: 'emergentPatternsS16',
            path: 'natal.structuralAndRelational.emergentPatternsS16',
            label: 'Emergent Patterns (S16)',
            description: 'Higher-order chart-wide relational configurations.',
          },
          {
            key: 'structuralFindings',
            path: 'natal.structuralAndRelational.structuralFindings',
            label: 'Structural Findings Synthesis',
            description: 'Distilled structural findings across S01–S16.',
          },
        ],
      },
      {
        digestKind: 'natal',
        key: 'modificationIntelligence',
        path: 'natal.modificationIntelligence',
        label: 'Modification Intelligence (K05 + Q05/Q06)',
        description:
          'Yoga & Dosha qualifications, Neecha Bhanga audits, I05 targeted cancellation vs I06 independent compensation, and K05 mechanisms.',
        metadataKeys: ['availability'],
        subModules: [
          {
            key: 'i01QualificationSummary',
            path: 'natal.modificationIntelligence.i01QualificationSummary',
            label: 'I01 Qualification Summary',
            description: 'Three-valued (true/false/indeterminate) yoga/dosha qualification tallies and evaluations.',
          },
          {
            key: 'yogas',
            path: 'natal.modificationIntelligence.yogas',
            label: 'Yogas',
            description: 'Qualified, conditional, suppressed, failed, and unverified provider Yogas.',
          },
          {
            key: 'doshas',
            path: 'natal.modificationIntelligence.doshas',
            label: 'Doshas',
            description: 'Evaluated Doshas preserving ORIGINAL -> MODIFIED -> RESIDUAL condition lineage.',
          },
          {
            key: 'neechaBhangaAudits',
            path: 'natal.modificationIntelligence.neechaBhangaAudits',
            label: 'Neecha Bhanga Audits',
            description: 'Rule-by-rule debilitation mitigation/cancellation audits.',
          },
          {
            key: 'interactionMechanismsK05',
            path: 'natal.modificationIntelligence.interactionMechanismsK05',
            label: 'K05 Interaction Mechanisms (I02–I14)',
            description: 'State transitions, reinforcements, attenuations, I05/I06 split, transformations, and emergent configs.',
          },
          {
            key: 'yogaDoshaCoexistence',
            path: 'natal.modificationIntelligence.yogaDoshaCoexistence',
            label: 'Yoga–Dosha Coexistence',
            description: 'Coexistence dynamics without false scalar cancellation.',
          },
        ],
      },
      {
        digestKind: 'natal',
        key: 'conflictAndReconciliation',
        path: 'natal.conflictAndReconciliation',
        label: 'Conflict & Reconciliation (K07)',
        description:
          'Contradiction identification (CIRs), reconciliation rules (RERs), unresolved computational discrepancies, and competing math profiles.',
        metadataKeys: ['availability'],
        subModules: [
          {
            key: 'summaryCounts',
            path: 'natal.conflictAndReconciliation.summaryCounts',
            label: 'K07 Summary Counts',
            description: 'Totals of conflicts, reconciliations, and unresolved tensions.',
          },
          {
            key: 'conflictsCIRs',
            path: 'natal.conflictAndReconciliation.conflictsCIRs',
            label: 'Conflicts (CIRs)',
            description: 'Identified astrological and framework contradictions.',
          },
          {
            key: 'reconciliationsRERs',
            path: 'natal.conflictAndReconciliation.reconciliationsRERs',
            label: 'Reconciliations (RERs)',
            description: 'Structured reconciliation explanations preserving dual truth.',
          },
          {
            key: 'conflictDependencyLinks',
            path: 'natal.conflictAndReconciliation.conflictDependencyLinks',
            label: 'Conflict Dependency Links',
            description: 'Downstream dependencies affected by unresolved conflicts.',
          },
          {
            key: 'unreconcilableComputationalDiscrepancies',
            path: 'natal.conflictAndReconciliation.unreconcilableComputationalDiscrepancies',
            label: 'Unreconcilable Discrepancies',
            description: 'Cross-provider or frame discrepancies that cannot be flattened.',
          },
          {
            key: 'issueRegisterFindingsSummary',
            path: 'natal.conflictAndReconciliation.issueRegisterFindingsSummary',
            label: 'Issue Register Findings',
            description: 'Known astronomical/methodological calibration notices.',
          },
          {
            key: 'conflictResolutionMatrix',
            path: 'natal.conflictAndReconciliation.conflictResolutionMatrix',
            label: 'Conflict Resolution Matrix',
            description: 'Matrix across competing evidence stances.',
          },
          {
            key: 'competingMathProfiles',
            path: 'natal.conflictAndReconciliation.competingMathProfiles',
            label: 'Competing Math Profiles',
            description: 'Variance across classical calculation conventions.',
          },
          {
            key: 'nonCollapseNotice',
            path: 'natal.conflictAndReconciliation.nonCollapseNotice',
            label: 'Non-Collapse Notice',
            description: 'Explicit epistemic statement against synthetic score averaging.',
          },
        ],
      },
      {
        digestKind: 'natal',
        key: 'houseAndLifeDomainIntelligence',
        path: 'natal.houseAndLifeDomainIntelligence',
        label: 'House & Life Domain Intelligence (K06 + Q07 + K08)',
        description:
          'Functional deliverability of all 12 houses, all 9 K08 life domains & 34 subfunctions, causal pathways, prerequisites, and stress tests.',
        metadataKeys: ['availability'],
        subModules: [
          {
            key: 'housesFunctionalDeliverability',
            path: 'natal.houseAndLifeDomainIntelligence.housesFunctionalDeliverability',
            label: 'Houses Functional Deliverability (1–12)',
            description: 'Promise vs delivery condition for each of the 12 Bhavas.',
          },
          {
            key: 'domainsAll9',
            path: 'natal.houseAndLifeDomainIntelligence.domainsAll9',
            label: 'All 9 Life Domains & 34 Subfunctions',
            description: 'Complete K08 natal domain profiles separating support from constraint.',
          },
          {
            key: 'domainPlanetMatrix',
            path: 'natal.houseAndLifeDomainIntelligence.domainPlanetMatrix',
            label: 'Domain–Planet Matrix',
            description: 'Contribution mapping between all 9 Grahas and all 9 domains.',
          },
          {
            key: 'potentialDeliverabilityMatrix',
            path: 'natal.houseAndLifeDomainIntelligence.potentialDeliverabilityMatrix',
            label: 'Potential vs Deliverability Matrix',
            description: 'Promise quality vs operational expression bottlenecks.',
          },
          {
            key: 'causalPathwaysAndPrerequisites',
            path: 'natal.houseAndLifeDomainIntelligence.causalPathwaysAndPrerequisites',
            label: 'Causal Pathways, Prerequisites & Stress Tests',
            description: 'Expression pathways, prerequisite ledger, overlaps, concentrations, and stress-test scenarios.',
          },
          {
            key: 'natalDeliverabilitySignature',
            path: 'natal.houseAndLifeDomainIntelligence.natalDeliverabilitySignature',
            label: 'Natal Deliverability Signature',
            description: 'Chart-wide K08 natal deliverability signature.',
          },
        ],
      },
      {
        digestKind: 'natal',
        key: 'natalK10Adjudication',
        path: 'natal.natalK10Adjudication',
        label: 'Natal K10 Adjudication',
        description:
          'Adjudicated natal verdicts across all 9 domains, top configuration/CDR propositions, and Lagna foundation with challenges & lineage audits.',
        metadataKeys: ['source', 'engineVersion', 'k10Hash', 'r09RulesExecutedCount', 'unavailableReason'],
        subModules: [
          {
            key: 'summaryCounts',
            path: 'natal.natalK10Adjudication.summaryCounts',
            label: 'K10 Summary Counts',
            description: 'Tallies by adjudicated verdict class (supported/conditional/contested/unsupported).',
          },
          {
            key: 'domainVerdictsAll9',
            path: 'natal.natalK10Adjudication.domainVerdictsAll9',
            label: 'All 9 Domain Adjudicated Verdicts',
            description: 'Full K10 reasoning, independent AC units, contradictions, counter-challenges, and sufficiency ledgers per domain.',
          },
          {
            key: 'configurationAndLagnaVerdicts',
            path: 'natal.natalK10Adjudication.configurationAndLagnaVerdicts',
            label: 'Configuration (CDR) & Lagna Verdicts',
            description: 'K10 adjudication of Lagna foundation and major Yogas/Doshas/configurations.',
          },
        ],
      },
    ],
  },
  {
    digestKind: 'timing',
    path: 'timing',
    label: 'Timing Analytical Digest',
    description:
      'Complete temporal intelligence for a target date across T01–T08 + K09: Vimshottari chronology, co-periods, transits, activations, 9-domain dynamics, and convergence.',
    blocks: [
      {
        digestKind: 'timing',
        key: 'epistemicFoundation',
        path: 'timing.epistemicFoundation',
        label: 'Timing Epistemic Foundation',
        description:
          'Target timestamp, ephemeris provenance, outer-planet velocity support, T03 deferred mechanisms, and temporal epistemic locks.',
        metadataKeys: [
          'profileId',
          'profileName',
          'referenceDateIso',
          'targetUtcIso',
          'ianaTimezone',
          'evidenceOrigin',
          'ephemerisProvenance',
          'precisionClass',
          'providerSource',
          'cadence',
          'outerPlanetsSupported',
          'velocitiesAvailableForOuterPlanets',
        ],
        subModules: [
          {
            key: 't01ToT08Provenance',
            path: 'timing.epistemicFoundation.t01ToT08Provenance',
            label: 'T01–T08 Engine Provenance',
            description: 'Sub-engine availability and transit data origin across T01–T08.',
          },
          {
            key: 't03DeferredMechanisms',
            path: 'timing.epistemicFoundation.t03DeferredMechanisms',
            label: 'T03 Deferred Mechanisms Registry',
            description: 'Explicitly deferred classical transit refinements.',
          },
          {
            key: 'omissionsAndLimitations',
            path: 'timing.epistemicFoundation.omissionsAndLimitations',
            label: 'Omissions & Epistemic Notices',
            description: 'Temporal omissions and coverage limits.',
          },
          {
            key: 'epistemicLocks',
            path: 'timing.epistemicFoundation.epistemicLocks',
            label: 'Temporal Epistemic Locks',
            description: 'Non-subtraction, blocked scalar PDA product, and natal immutability guards.',
          },
        ],
      },
      {
        digestKind: 'timing',
        key: 'chronologicalIntelligence',
        path: 'timing.chronologicalIntelligence',
        label: 'Chronological Intelligence (T01 / T02 / K09)',
        description:
          'Timebase, convention catalog, active 5-level Vimshottari stack, upcoming transitions, boundary events, TPAP profiles, and clock registry.',
        metadataKeys: ['availability'],
        subModules: [
          {
            key: 'timebase',
            path: 'timing.chronologicalIntelligence.timebase',
            label: 'Timebase & Target Instant',
            description: 'Target UTC/local instant and evaluation timebase bounds.',
          },
          {
            key: 'conventionCatalog',
            path: 'timing.chronologicalIntelligence.conventionCatalog',
            label: 'Convention Catalog',
            description: 'Dasha year-length and chronological calculation conventions.',
          },
          {
            key: 'activeStack',
            path: 'timing.chronologicalIntelligence.activeStack',
            label: 'Active Stack Summary',
            description: 'Current Mahadasha-through-Prana lord stack.',
          },
          {
            key: 'activeIntervals',
            path: 'timing.chronologicalIntelligence.activeIntervals',
            label: '5-Level Active Intervals',
            description: 'Exact UTC intervals, durationDays, remainingDays, percentElapsed, and boundary risk.',
          },
          {
            key: 'upcomingTransitions',
            path: 'timing.chronologicalIntelligence.upcomingTransitions',
            label: 'Upcoming Transitions',
            description: 'Next approaching period shifts across levels.',
          },
          {
            key: 'boundaryEvents',
            path: 'timing.chronologicalIntelligence.boundaryEvents',
            label: 'Boundary Events (Sandhi)',
            description: 'Sensitive period boundary crossings.',
          },
          {
            key: 'periodLordProfiles',
            path: 'timing.chronologicalIntelligence.periodLordProfiles',
            label: 'Period Lord Profiles (TPAP & Dossiers)',
            description: 'Temporal Authority Profiles (TPAP) and natal dossiers for active lords.',
          },
          {
            key: 'atigSummary',
            path: 'timing.chronologicalIntelligence.atigSummary',
            label: 'ATIG Summary',
            description: 'Active Temporal Influence Graph summary.',
          },
          {
            key: 'clockRegistry',
            path: 'timing.chronologicalIntelligence.clockRegistry',
            label: 'Clock Registry',
            description: 'Active vs unavailable timing clocks.',
          },
        ],
      },
      {
        digestKind: 'timing',
        key: 'coPeriodIntelligence',
        path: 'timing.coPeriodIntelligence',
        label: 'Co-Period Intelligence (T02 / K09)',
        description:
          'Co-period lord pair interactions with rationales, deduplication audits, PAC, structural turnover, and PP01–PP20 index.',
        metadataKeys: ['availability'],
        subModules: [
          {
            key: 'coPeriodInteractions',
            path: 'timing.coPeriodIntelligence.coPeriodInteractions',
            label: 'Co-Period Interactions',
            description: 'Pairwise Dasha lord interactions with full rationales[] and aspect/conjunction flags.',
          },
          {
            key: 'deduplicationAudit',
            path: 'timing.coPeriodIntelligence.deduplicationAudit',
            label: 'Deduplication Audit',
            description: 'Lineage deduplication across co-period pairings.',
          },
          {
            key: 'periodAuthorityConcentrationPac',
            path: 'timing.coPeriodIntelligence.periodAuthorityConcentrationPac',
            label: 'Period Authority Concentration (PAC)',
            description: 'Concentration of temporal authority across active lords.',
          },
          {
            key: 'structuralSignatures',
            path: 'timing.coPeriodIntelligence.structuralSignatures',
            label: 'Structural Signatures',
            description: 'Co-period structural pattern signatures.',
          },
          {
            key: 'structuralTurnover',
            path: 'timing.coPeriodIntelligence.structuralTurnover',
            label: 'Structural Turnover',
            description: 'Regime shift dynamics across period boundaries.',
          },
          {
            key: 'preservedResidualConstraints',
            path: 'timing.coPeriodIntelligence.preservedResidualConstraints',
            label: 'Preserved Residual Constraints',
            description: 'Non-cancelled constraints carried through current co-periods.',
          },
          {
            key: 'dossierCollectionIndexPP01ToPP20',
            path: 'timing.coPeriodIntelligence.dossierCollectionIndexPP01ToPP20',
            label: 'Dossier Index (PP01–PP20)',
            description: 'Index of period-lord structural dossier slices.',
          },
        ],
      },
      {
        digestKind: 'timing',
        key: 'transitIntelligence',
        path: 'timing.transitIntelligence',
        label: 'Transit Intelligence (T03 / K09)',
        description:
          'Gochar planetary positions, retrograde stations, natal contacts, Ashtakavarga transit bindus, susceptibilities, and Dasha–transit alignments.',
        metadataKeys: ['availability'],
        subModules: [
          {
            key: 'transitBodiesAtTarget',
            path: 'timing.transitIntelligence.transitBodiesAtTarget',
            label: 'Transit Bodies at Target',
            description: 'Longitudes, signs, nakshatras, speeds, and house overlays for transiting planets.',
          },
          {
            key: 'retrogradeStationEpisodes',
            path: 'timing.transitIntelligence.retrogradeStationEpisodes',
            label: 'Retrograde & Station Episodes',
            description: 'Nearby stationary/retrograde windows.',
          },
          {
            key: 'transitNatalContacts',
            path: 'timing.transitIntelligence.transitNatalContacts',
            label: 'Transit-to-Natal Contacts',
            description: 'Orb-graded aspects, conjunctions, and return contacts.',
          },
          {
            key: 'ashtakavargaTransitBindings',
            path: 'timing.transitIntelligence.ashtakavargaTransitBindings',
            label: 'Ashtakavarga Transit Bindings',
            description: 'BAV/SAV transit support in transited signs.',
          },
          {
            key: 'natalSusceptibilities',
            path: 'timing.transitIntelligence.natalSusceptibilities',
            label: 'Natal Susceptibilities',
            description: 'Natal points currently sensitized to transit triggers.',
          },
          {
            key: 'periodLordTransitAlignments',
            path: 'timing.transitIntelligence.periodLordTransitAlignments',
            label: 'Period Lord × Transit Alignments',
            description: 'Where active Dasha lords synchronize with live transits.',
          },
        ],
      },
      {
        digestKind: 'timing',
        key: 'activationIntelligence',
        path: 'timing.activationIntelligence',
        label: 'Activation Intelligence (T04 / K09)',
        description:
          '3-valued activation outcomes, temporal YTAP/DTAP yoga/dosha triggers, temporal functional pathways, emergent structures, and residual records.',
        metadataKeys: ['availability'],
        subModules: [
          {
            key: 'activationDependencyGraph',
            path: 'timing.activationIntelligence.activationDependencyGraph',
            label: 'Activation Dependency Graph',
            description: 'Graph summary of triggered natal dependencies.',
          },
          {
            key: 'activationRecords',
            path: 'timing.activationIntelligence.activationRecords',
            label: 'Activation Records',
            description: 'Distilled 3-valued (Strong Kleene) activation verdicts.',
          },
          {
            key: 'orderedInteractionsAndModifications',
            path: 'timing.activationIntelligence.orderedInteractionsAndModifications',
            label: 'Ordered Interactions & Modifications',
            description: 'Temporal interaction sequences.',
          },
          {
            key: 'yogaTemporalProfilesYTAP',
            path: 'timing.activationIntelligence.yogaTemporalProfilesYTAP',
            label: 'Yoga Temporal Profiles (YTAP)',
            description: 'Currently activated or dormant natal Yogas.',
          },
          {
            key: 'doshaTemporalProfilesDTAP',
            path: 'timing.activationIntelligence.doshaTemporalProfilesDTAP',
            label: 'Dosha Temporal Profiles (DTAP)',
            description: 'Currently triggered or restrained natal Doshas.',
          },
          {
            key: 'temporalFunctionalPathwaysTFEP',
            path: 'timing.activationIntelligence.temporalFunctionalPathwaysTFEP',
            label: 'Temporal Functional Pathways (TFEP)',
            description: 'Live causal pathways from natal promise to current expression.',
          },
          {
            key: 'emergentStructuresES',
            path: 'timing.activationIntelligence.emergentStructuresES',
            label: 'Emergent Temporal Structures (ES)',
            description: 'Time-bound structures formed by period + transit overlay.',
          },
          {
            key: 'residualRecordsTR',
            path: 'timing.activationIntelligence.residualRecordsTR',
            label: 'Residual Records (TR)',
            description: 'Preserved temporal constraints surviving modification.',
          },
          {
            key: 'configurationActivationsK09',
            path: 'timing.activationIntelligence.configurationActivationsK09',
            label: 'K09 Configuration Activations',
            description: 'Active state of structural configurations in K09.',
          },
          {
            key: 'dependencyActivationsK09',
            path: 'timing.activationIntelligence.dependencyActivationsK09',
            label: 'K09 Dependency Activations',
            description: 'Dependency satisfaction state in current window.',
          },
        ],
      },
      {
        digestKind: 'timing',
        key: 'dynamicLifeDomainIntelligence',
        path: 'timing.dynamicLifeDomainIntelligence',
        label: 'Dynamic Life Domain Intelligence & Phases (T05 / K09)',
        description:
          'All 9 dynamic domain architectures (separated T_S vs T_C), cross-domain interactions, emergent life phases (ELPR), and K09 reconciliation ledger.',
        metadataKeys: [
          'availability',
          'horizonStartUtcIso',
          'horizonEndUtcExclusiveIso',
          'phasesEqualRawDashaBoundaries',
          'spansAcrossDashaBoundariesCount',
          'splitsWithinSingleDashaCount',
        ],
        subModules: [
          {
            key: 'all9DomainProfiles',
            path: 'timing.dynamicLifeDomainIntelligence.all9DomainProfiles',
            label: 'All 9 Dynamic Domain Profiles',
            description: 'T_S(t) vs T_C(t) vectors, emphasis, momentum, resilience, and 34 subfunctions.',
          },
          {
            key: 'crossDomainInteractions',
            path: 'timing.dynamicLifeDomainIntelligence.crossDomainInteractions',
            label: 'Cross-Domain Interactions',
            description: 'Live trade-offs and spillovers across domains.',
          },
          {
            key: 'emergentLifePhasesELPR',
            path: 'timing.dynamicLifeDomainIntelligence.emergentLifePhasesELPR',
            label: 'Emergent Life Phases (ELPR)',
            description: 'Unified life-phase windows transcending raw Dasha cutoffs.',
          },
          {
            key: 'phaseTransitions',
            path: 'timing.dynamicLifeDomainIntelligence.phaseTransitions',
            label: 'Phase Transitions',
            description: 'Inflection points entering or exiting emergent phases.',
          },
          {
            key: 'dynamicStructuralSignatureDTSS',
            path: 'timing.dynamicLifeDomainIntelligence.dynamicStructuralSignatureDTSS',
            label: 'Dynamic Structural Signature (DTSS)',
            description: 'Macro temporal signature for the active horizon.',
          },
          {
            key: 'activeTemporalFingerprints',
            path: 'timing.dynamicLifeDomainIntelligence.activeTemporalFingerprints',
            label: 'Active Temporal Fingerprints',
            description: 'Recognized dynamic temporal motifs.',
          },
          {
            key: 'k09ConflictReconciliationLedger',
            path: 'timing.dynamicLifeDomainIntelligence.k09ConflictReconciliationLedger',
            label: 'K09 Conflict Reconciliation Ledger',
            description: 'Temporal conflicts and reconciliations across clocks.',
          },
        ],
      },
      {
        digestKind: 'timing',
        key: 'convergenceAndAdjudicationAll9Domains',
        path: 'timing.convergenceAndAdjudicationAll9Domains',
        label: 'Convergence & Adjudication Across All 9 Domains (T06–T08)',
        description:
          'Multi-clock convergence (MCCD), action/event windows (T07), and temporal adjudication (T08) for all 9 domains plus compact summary table.',
        metadataKeys: ['coverageMode', 'evaluatedDomainIds', 'omittedDomainIds'],
        subModules: [
          {
            key: 'crossDomainSummaryTable',
            path: 'timing.convergenceAndAdjudicationAll9Domains.crossDomainSummaryTable',
            label: 'Cross-Domain Summary Table (All 9)',
            description: 'Compact comparison row per domain: MCCD verdict, EPR/APR, W_core interval, and T08 conclusion.',
          },
          {
            key: 'byDomain',
            path: 'timing.convergenceAndAdjudicationAll9Domains.byDomain',
            label: 'Full 9-Domain T06–T08 Details',
            description: 'Complete MCCD, LOMO/LOCO sensitivity, candidate/blocked windows, and 8D T08 adjudication per domain.',
          },
        ],
      },
    ],
  },
] as const;

// ============================================================================
// Catalog Lookup & Hierarchical Source Path Normalization
// ============================================================================

const VALID_ROOT_PATHS = new Set<string>(['natal', 'timing']);
const BLOCK_DESCRIPTOR_BY_PATH = new Map<string, DigestBlockDescriptor>();
const SUBMODULE_DESCRIPTOR_BY_PATH = new Map<string, DigestSubModuleDescriptor>();
const ORDERED_PATH_RANK = new Map<string, number>();

{
  let rank = 0;
  for (const group of DIGEST_SOURCE_CATALOG) {
    ORDERED_PATH_RANK.set(group.path, rank++);
    for (const block of group.blocks) {
      BLOCK_DESCRIPTOR_BY_PATH.set(block.path, block);
      ORDERED_PATH_RANK.set(block.path, rank++);
      for (const sub of block.subModules) {
        SUBMODULE_DESCRIPTOR_BY_PATH.set(sub.path, sub);
        ORDERED_PATH_RANK.set(sub.path, rank++);
      }
    }
  }
}

export function isValidDigestSourcePath(rawPath: string): boolean {
  const p = String(rawPath || '').trim();
  return (
    VALID_ROOT_PATHS.has(p) ||
    BLOCK_DESCRIPTOR_BY_PATH.has(p) ||
    SUBMODULE_DESCRIPTOR_BY_PATH.has(p)
  );
}

export function getCatalogBlockByPath(path: string): DigestBlockDescriptor | null {
  return BLOCK_DESCRIPTOR_BY_PATH.get(path) ?? null;
}

export function getCatalogSubModuleByPath(path: string): DigestSubModuleDescriptor | null {
  return SUBMODULE_DESCRIPTOR_BY_PATH.get(path) ?? null;
}

export function parseDigestSelectionNode(path: string): DigestSelectionNode | null {
  if (!isValidDigestSourcePath(path)) return null;
  const parts = path.split('.');
  const digestKind = parts[0] as WorkingNoteDigestKind;
  return {
    path,
    digestKind,
    blockKey: parts.length >= 2 ? parts[1] : null,
    subModuleKey: parts.length >= 3 ? parts[2] : null,
  };
}

/**
 * Validates and deduplicates hierarchical digest selection paths:
 *  - Drops unknown/invalid paths (recorded separately when `validateSourceSpec` is called)
 *  - Collapses parent+child overlaps (`natal` supersedes `natal.*`; `natal.X` supersedes `natal.X.*`)
 *  - Collapses complete sets of sibling selections upward where all siblings are checked
 *    (all sub-modules of a block -> block path; all blocks of a digest -> root digest path)
 *  - Sorts deterministically in catalog order so sourceSpecHash is order-independent.
 */
export function normalizeSourceSpec(input: Partial<WorkingNoteSourceSpec> | null | undefined): {
  spec: WorkingNoteSourceSpec;
  invalidPaths: string[];
} {
  const rawPaths = Array.isArray(input?.selectedPaths) ? input!.selectedPaths : [];
  const validSet = new Set<string>();
  const invalidPaths: string[] = [];

  for (const raw of rawPaths) {
    const p = typeof raw === 'string' ? raw.trim() : '';
    if (!p) continue;
    if (isValidDigestSourcePath(p)) {
      validSet.add(p);
    } else {
      invalidPaths.push(p);
    }
  }

  // Upward collapse: if all sub-modules of a block are selected, promote to the block path
  for (const group of DIGEST_SOURCE_CATALOG) {
    for (const block of group.blocks) {
      if (
        block.subModules.length > 0 &&
        block.subModules.every((sub) => validSet.has(sub.path))
      ) {
        validSet.add(block.path);
      }
    }
    if (group.blocks.length > 0 && group.blocks.every((b) => validSet.has(b.path))) {
      validSet.add(group.path);
    }
  }

  // Downward deduplication: remove children superseded by an already-selected ancestor
  const deduplicated: string[] = [];
  for (const p of validSet) {
    const parts = p.split('.');
    if (parts.length === 2 && validSet.has(parts[0])) {
      continue;
    }
    if (
      parts.length === 3 &&
      (validSet.has(parts[0]) || validSet.has(`${parts[0]}.${parts[1]}`))
    ) {
      continue;
    }
    deduplicated.push(p);
  }

  deduplicated.sort(
    (a, b) => (ORDERED_PATH_RANK.get(a) ?? 9999) - (ORDERED_PATH_RANK.get(b) ?? 9999)
  );

  return {
    spec: {
      selectedPaths: deduplicated,
      includeAvailabilityFlags: input?.includeAvailabilityFlags !== false,
    },
    invalidPaths,
  };
}

/**
 * Automatically derives whether a Lens is strictly `natal_only` or `timing_dependent`
 * from its normalized `source_spec_json`.
 */
export function deriveScopeClassification(
  input: Partial<WorkingNoteSourceSpec> | null | undefined
): WorkingNoteScopeClassification {
  const { spec } = normalizeSourceSpec(input);
  for (const path of spec.selectedPaths) {
    if (path === 'timing' || path.startsWith('timing.')) {
      return 'timing_dependent';
    }
  }
  return 'natal_only';
}

// ============================================================================
// Portable Analytical Lens Library Contract (Bulk Export / Import)
// ============================================================================

export const ANALYTICAL_LENS_LIBRARY_FORMAT_VERSION =
  'cosmiccouncil_analytical_lens_library.1.0' as const;

export const WORKING_NOTE_CONTEXT_WARNING_TOKENS = 400_000;

export interface PortableAnalyticalLensDefinition {
  slug: string;
  name: string;
  description: string;
  scope_classification?: WorkingNoteScopeClassification;
  source_spec_json: WorkingNoteSourceSpec;
  system_prompt: string;
  user_prompt_template: string;
  model_id: string | null;
  model_params_json: LensModelParams;
  is_active: boolean;
  sort_order: number;
}

export interface AnalyticalLensLibraryExportPayload {
  formatVersion: typeof ANALYTICAL_LENS_LIBRARY_FORMAT_VERSION;
  exportedAt: string;
  lensCount: number;
  lenses: PortableAnalyticalLensDefinition[];
}

export type LensImportClassification = 'create' | 'update' | 'unchanged' | 'error';

export interface AnalyticalLensImportPreviewItem {
  index: number;
  rawSlug: string;
  slug: string;
  name: string;
  classification: LensImportClassification;
  scopeClassification: WorkingNoteScopeClassification;
  changedFields: string[];
  errors: string[];
  warnings: string[];
  existingVersion: number | null;
  nextVersion: number | null;
}

export interface AnalyticalLensImportConcurrencyToken {
  expectedVersions: Record<string, number>;
  expectedAbsentSlugs: string[];
}

export interface AnalyticalLensImportResult {
  formatVersion: typeof ANALYTICAL_LENS_LIBRARY_FORMAT_VERSION;
  dryRun: boolean;
  committed: boolean;
  summary: {
    total: number;
    create: number;
    update: number;
    unchanged: number;
    error: number;
  };
  hasErrors: boolean;
  concurrencyToken: AnalyticalLensImportConcurrencyToken;
  items: AnalyticalLensImportPreviewItem[];
  appliedLenses?: AnalyticalLensRecord[];
}

export function extractRunExecutionTelemetry(
  run: Pick<WorkingNoteRunRecord, 'status' | 'error_message'> &
    Partial<Pick<WorkingNoteRunRecord, 'prompt_snapshot_json' | 'output_markdown'>>
): WorkingNoteExecutionTelemetry | null {
  const snapshot = run.prompt_snapshot_json;
  if (snapshot && typeof snapshot === 'object' && !Array.isArray(snapshot)) {
    const raw = (snapshot as Record<string, unknown>).executionTelemetry;
    if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
      return raw as WorkingNoteExecutionTelemetry;
    }
  }
  return null;
}

export function classifyRunDiagnosticDisplay(
  run: Pick<WorkingNoteRunRecord, 'status' | 'error_message'> &
    Partial<Pick<WorkingNoteRunRecord, 'prompt_snapshot_json' | 'output_markdown'>>
): {
  outcome: WorkingNoteExecutionOutcome | 'running';
  label: string;
  tone: 'emerald' | 'amber' | 'terracotta';
  usableAsWorkingNote: boolean;
  truncated: boolean;
  telemetry: WorkingNoteExecutionTelemetry | null;
} {
  const telemetry = extractRunExecutionTelemetry(run);
  if (run.status === 'running') {
    return {
      outcome: 'running',
      label: 'Running',
      tone: 'amber',
      usableAsWorkingNote: false,
      truncated: false,
      telemetry,
    };
  }
  if (run.status === 'aborted' || telemetry?.outcomeClassification === 'aborted') {
    return {
      outcome: 'aborted',
      label: 'Aborted',
      tone: 'terracotta',
      usableAsWorkingNote: false,
      truncated: Boolean(telemetry?.truncated),
      telemetry,
    };
  }
  if (telemetry) {
    if (telemetry.outcomeClassification === 'truncated') {
      return {
        outcome: 'truncated',
        label: 'Truncated (Partial)',
        tone: 'amber',
        usableAsWorkingNote: false,
        truncated: true,
        telemetry,
      };
    }
    if (telemetry.outcomeClassification === 'reasoning_exhausted') {
      return {
        outcome: 'reasoning_exhausted',
        label: 'Reasoning Exhausted',
        tone: 'terracotta',
        usableAsWorkingNote: false,
        truncated: telemetry.truncated,
        telemetry,
      };
    }
    if (telemetry.outcomeClassification === 'empty_output') {
      return {
        outcome: 'empty_output',
        label: 'Empty Output',
        tone: 'terracotta',
        usableAsWorkingNote: false,
        truncated: telemetry.truncated,
        telemetry,
      };
    }
    if (telemetry.outcomeClassification === 'failed') {
      return {
        outcome: 'failed',
        label: 'Failed',
        tone: 'terracotta',
        usableAsWorkingNote: false,
        truncated: telemetry.truncated,
        telemetry,
      };
    }
    return {
      outcome: 'completed',
      label: 'Completed',
      tone: 'emerald',
      usableAsWorkingNote: telemetry.usableAsWorkingNote !== false && run.status === 'completed',
      truncated: false,
      telemetry,
    };
  }

  const errMsg = String(run.error_message || '');
  if (run.status === 'failed') {
    if (/^Output truncated/i.test(errMsg) || /finish_reason=length/i.test(errMsg)) {
      return {
        outcome: 'truncated',
        label: 'Truncated (Partial)',
        tone: 'amber',
        usableAsWorkingNote: false,
        truncated: true,
        telemetry: null,
      };
    }
    if (/exhausted output budget on internal reasoning/i.test(errMsg)) {
      return {
        outcome: 'reasoning_exhausted',
        label: 'Reasoning Exhausted',
        tone: 'terracotta',
        usableAsWorkingNote: false,
        truncated: false,
        telemetry: null,
      };
    }
    if (/returned empty visible output/i.test(errMsg)) {
      return {
        outcome: 'empty_output',
        label: 'Empty Output',
        tone: 'terracotta',
        usableAsWorkingNote: false,
        truncated: false,
        telemetry: null,
      };
    }
    return {
      outcome: 'failed',
      label: 'Failed',
      tone: 'terracotta',
      usableAsWorkingNote: false,
      truncated: false,
      telemetry: null,
    };
  }

  return {
    outcome: 'completed',
    label: 'Completed',
    tone: 'emerald',
    usableAsWorkingNote: true,
    truncated: false,
    telemetry: null,
  };
}

