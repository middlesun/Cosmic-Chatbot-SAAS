# Chart Intelligence — Specifications-to-Implementation Map

This index maps CosmicCouncil's proprietary deterministic specifications (`V2`, `K01–K10`, `Q01–Q08`, `T01–T08`, `R01–R09`, `AT01–AT08`, `O01–O12`) to exact code modules, database tables, and UI pillars — and cleanly separates Chart Intelligence from consumer pathways (`Chart Insights`, classical consultation libraries, `Videos`).

---

## 1. Layer-by-Layer Implementation Map

| Layer | Specification Docs | Authoritative Source Directories / Key Files |
|---|---|---|
| **L0–L1: Foundational V2 Engine (`Layer A/B/C`, `Shadbala`/`Bhavabala`)** | `docs/V2_LAYER_C_INTERFACE.md`, `docs/SHADBALA_BHAVABALA_ISSUE_REGISTER.md` | `server/services/v2Engine/` (`49` files incl. `acquisition.ts`, `birthInstant.ts`, `normalizer.ts`, `compiler.ts`, `datasetManifest.ts`, `layerCContract.ts`, `localVedicMath.ts`, `localAshtakavarga.ts`, `canonicalStrength/*`), `server/services/astrologyProviders/` (`freeAstroApiAdapter.ts`, `freeAstroApiRateLimiter.ts`, `registry.ts`) |
| **L2: Natal & Structural Kernel (`K01–K10`)** | `docs/ANALYTICAL_KERNEL_K01.md`–`K07.md`, `docs/specs/CosmicCouncil_K05..K09*.md`, `docs/DEV07_K08_K09_CHECKPOINT.md` | `server/services/analyticalKernel/`: `extractors/*` (`K01`), `planetaryState*.ts` (`K02`), `contextualAuthorityEngine.ts` (`K03`), `natalIntelligenceGraph.ts` / `dispositorDependencyEngine.ts` / `graphTraversal.ts` (`K04`), `k05*.ts` (`K05`), `k06*.ts` (`K06`), `k07*.ts` (`K07`), `k08*.ts` (`K08`), `k09*.ts` (`K09`), `k10AdjudicationEngine.ts` / `k10RefineEngine.ts` (`K10`), `lineage.ts`, `repositoryBuilder.ts`, `uncertaintyBridge.ts` |
| **L2: Quantitative Kernel (`Q01–Q08`)** | `docs/QUANTITATIVE_KERNEL_Q01.md`–`Q07_Q08.md`, `docs/specs/DEV06_Q03_Q04_Implementation_Plan.md`, `docs/DEV08_CHART_INTELLIGENCE_CHECKPOINT.md` | `server/services/analyticalKernel/`: `q01*.ts` (`9` files, normalization/eligibility/weighting), `q02*.ts` (`9` files, Planetary Health), `q03*.ts` (`6` files, Ascendant Health), `q04*.ts` (`6` files, Planetary Authority), `q05q06*.ts` (`5` files, Yoga/Dosha Strength), `q07*.ts` (`3` files, Comparative), `q08DependabilityAndScenarios.ts` (`Q08` 24-scenario perturbation), `dev08aGovernanceRegistry.ts` |
| **L3: Temporal Intelligence (`T01–T08`)** | `docs/specs/CosmicCouncil_Final_Foundational_Development_Master_v1.0_7643de8c.md` (`T01–T08`), `docs/FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md` | `server/services/analyticalKernel/t01TemporalFoundation.ts`–`t08TemporalAdjudication.ts`, `transitEphemerisSeries.ts`, `server/services/temporalEvaluationService.ts`, `server/routes/temporalEvaluation.ts`, migration `027_temporal_evaluation_tables.sql` |
| **Reliability Governance (`R01–R09`)** | `docs/specs/CosmicCouncil_Implementation_Approval_Directive_2026-12-05.md`, `docs/FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md` | `r01QualificationRegistry.ts`, `r03InteractionRegistry.ts`, `r04AuthorityRegistry.ts`, `r05DeliverabilityRegistry.ts`, `r06TemporalRegistry.ts`, `r08VerificationRegistry.ts`, `r09AdjudicationRegistry.ts`; **`R07`** (`R07_GRAPH_SET_MATH_MODELS`) lives in `ruleRegistry.ts` (`k04.r07.1.0`); `R02` planetary-state checks live in `K02` / `ruleRegistry.ts` / `q02Registry.ts` |
| **Projection & Persistence (`CI Backend`)** | `docs/DEV08_CHART_INTELLIGENCE_CHECKPOINT.md`, `docs/AUTONOMOUS_PREPARATION_SERVICE.md` | `server/services/chartIntelligence/` (`12` files: `accessPolicy.ts`, `profileBridge.ts`, `pipelineRunner.ts`, `sliceProjector.ts`, `compression.ts`, `snapshotCache.ts`, `entityRefResolver.ts`, `lineageResolver.ts`, `labComparator.ts`, `temporalT01ToT08Resolver.ts`, `types.ts`, `index.ts`), `server/services/chartIntelligenceSnapshotStore.ts`, `server/services/preparationJobProcessor.ts`, `server/routes/intelligence.ts`, migrations `025–031`, `037–039` |
| **L4: Analytical Toolkit (`AT01–AT08`, `82` Tools)** | `docs/specs/CosmicCouncil_Final_Foundational_Development_Master_v1.0_7643de8c.md` (`AT01–AT08`) | `server/services/analyticalToolkit/` (`9` files: `gateway.ts`, `capabilityRegistry.ts`, `toolIds.ts`, `retrievalAdapters.ts`, `v2UpgradeBridge.ts`, `snapshotSliceFallback.ts`, `cacheManager.ts`, `types.ts`, `index.ts`) |
| **L5: Adaptive Orchestration (`O01–O12`)** | `docs/specs/CosmicCouncil_Final_Foundational_Development_Master_v1.0_7643de8c.md` (`O01–O12`) | `server/services/orchestration/` (`11` files: `orchestrator.ts`, `framing.ts`, `archetypes.ts`, `investigation.ts`, `adjudication.ts`, `expression.ts`, `memory.ts`, `isr.ts`, `supabaseToolkitRepo.ts`, `types.ts`, `index.ts`), `server/services/consultationInspector.ts` |

---

## 2. Chart Intelligence Presentation Surface (`components/app/intelligence/` — `64` Files)

14 canonical pillars configured in `components/app/intelligence/intelligenceTypes.ts` and `panelRegistry.ts`, rendered via `ChartIntelligenceWorkspace.tsx` + `IntelligenceViewRenderer.tsx` (`WorkstationCanvas.tsx`, `AnalyticalKundliPanel.tsx`, `ContextualAnalyticalInspector.tsx`, and `lab/*` for Admin Model Lab):

1. `birth-chart` (`BirthChartFullView.tsx`)
2. `overview` (`views/OverviewWorkspace.tsx`)
3. `foundations` (`views/AscendantIntelligenceWorkspace.tsx`, `views/SignsNakshatrasWorkspace.tsx`)
4. `planets` (`PlanetaryIntelligenceWorkspace.tsx`)
5. `houses` (`views/HouseIntelligenceWorkspace.tsx`)
6. `yogas-doshas` (`views/YogaDoshaWorkspace.tsx`)
7. `structure` (`StructuralRelationalWorkspace.tsx`)
8. `divisional` (`views/DivisionalIntelligenceWorkspace.tsx`)
9. `potential` (`views/FunctionalIntelligenceWorkspace.tsx`)
10. `domains` (`views/LifeDomainsWorkspace.tsx`)
11. `timing` (`views/TimingIntelligenceWorkspace.tsx`)
12. `reliability` (`views/EvidenceReliabilityWorkspace.tsx`)
13. `tools` (`views/AnalyticalWorkbenchWorkspace.tsx` + `WorkstationCanvas.tsx`)
14. `laboratory` *(admin-only)* (`lab/ExperimentalModelSandboxView.tsx`, `lab/RefinementWorkbenchView.tsx`, `lab/LabOarDiagnosticPin.tsx`)

Chat deep-link consumer: `EmbeddedChartExplorer.tsx` (opened from grounded `EntityRef` chips in `ChatWorkspace.tsx`).

---

## 3. Non-CI Consumer Intelligence Pathways *(Must Remain Independent & Intact)*

- **Shared Classical Chart Engine:** `server/services/astrologyApi.ts`, `jyotishMath.ts`, `chartCompiler.ts`, `chartEnrichment.ts`, `dailyTransitsService.ts`. Powers consumer `BirthChartPage.tsx` / `ChartViewer.tsx`, `TimingRadarDashboard.tsx`, `Mini-Apps`, and classical fallback text.
- **Chart Insights (`v3` Dossier):** `server/services/natalDossierDeterministic.ts`, `natalDossier.ts`, `enginePromptDefaults.ts`, `components/app/ChartInsightsPage.tsx`, `components/app/dasha/VimshottariDashaExplorer.tsx`. Independent of CI snapshots.
- **Consumer Consultation Prompt & Formula Libraries:** `server/services/canonicalPlaybooks.ts`, `formulaCartridgesSeed.ts`, `westernFormulaSeed.ts`, `promptDefaults.ts`, `companionPresets.ts`. Preserved as historical/classical consultation assets — not Q/K/T math specs.
- **Self-Discovery Videos (`Cosmic Library`):** `server/services/knowledgeProfileMatcher.ts`, `knowledgeCatalogService.ts`, `components/app/DiscoverVideosPage.tsx`. Uses `Layer A` classical chart facts — zero CI snapshot dependency.
