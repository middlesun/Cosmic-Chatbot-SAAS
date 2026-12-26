# CosmicCouncil — Scripts Archive & On-Demand Index (`SCRIPTS_ARCHIVE_INDEX.md`)

> **Architecture:** **`33` files** in `scripts/` (`25` permanent executables + `7` non-executable reference volumes + this index) | **`107` scripts archived** (`81` On-Demand + `26` Historical) | **`−99` net files vs original `132`**.  
> **Prepared (UTC):** `2026-12-26T16:02:00Z` | **Zero Knowledge Loss:** Every archived script's complete verbatim source code resides inside `scripts/archive-volumes/VOL_S*.md` with binary-exact SHA-256 framing, and every executable exists individually in external `archive/scripts/`.

---

## 1. Permanently Retained Executables (`25` files — Always Local)

| Path | Role | Bytes |
| :--- | :--- | ---: |
| `scripts/lib/cliEnv.ts` | `SHARED_LIB` — Shared CLI environment loader used by worker & backfill CLIs | 2,405 |
| `scripts/lib/snapshotArtifactBuilder.ts` | `SHARED_LIB` — Imported directly by server/services/preparationJobProcessor.ts | 18,646 |
| `scripts/fixtures/astroway-chris4-sanitized.json` | `SHARED_FIXTURE` — Imported directly by server/services/workingNotes/fixtureRegistry.ts & 22 scripts | 702,292 |
| `scripts/fixtures/freeastroapi-v2-synthetic-layer-a-sanitized.json` | `SHARED_FIXTURE` — Imported directly by server/services/workingNotes/fixtureRegistry.ts | 604,105 |
| `scripts/fixtures/freeastroapiExportAdapter.ts` | `SHARED_FIXTURE` — Shared fixture adapter imported by 19 scripts | 29,412 |
| `scripts/fixtures/v2-offline-verification-fixtures.json` | `SHARED_FIXTURE` — Shared V2 offline verification corpus | 9,960,267 |
| `scripts/fixtures/charts/chris-3-birth-chart_0f73e755.json` | `SHARED_FIXTURE` — Shared chart fixture | 243,781 |
| `scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json` | `SHARED_FIXTURE` — Imported/read by server/services/workingNotes & lifePortrait & 50 scripts | 244,710 |
| `scripts/fixtures/charts/chris-new-birth-chart_c00320ea.json` | `SHARED_FIXTURE` — Shared chart fixture | 242,520 |
| `scripts/validateCloudflareInfra.mjs` | `PACKAGE_BUILD_DEPLOY` — package.json build, cf:validate, cf:deploy, cf:prep:deploy | 13,359 |
| `scripts/verifyDeploymentHealth.mjs` | `PACKAGE_BUILD_DEPLOY` — package.json cf:health | 4,775 |
| `scripts/verifyOperationalFixes.ts` | `PACKAGE_VERIFY_I2` — package.json verify:i2 | 223,848 |
| `scripts/verifyCloudflareOptimizations.ts` | `PACKAGE_VERIFY_I2` — package.json verify:i2 | 15,140 |
| `scripts/verifyProductionBudgets.ts` | `PACKAGE_VERIFY_I2` — package.json verify:i2 | 17,113 |
| `scripts/verifyAnalyticalEquivalence.ts` | `PACKAGE_VERIFY_I2` — package.json verify:i2 | 17,161 |
| `scripts/verifyPhase2SnapshotIsolation.ts` | `PACKAGE_VERIFY_I2` — package.json verify:i2 | 30,304 |
| `scripts/runPreparationWorker.ts` | `OPERATIONAL_CLI` — Node.js CLI polling daemon referenced by server comments | 5,283 |
| `scripts/backfillSnapshots.ts` | `OPERATIONAL_CLI` — Operational snapshot backfill CLI | 13,470 |
| `scripts/verifyPhase01AtomicFinance.ts` | `CORE_REGRESSION` — Critical wallet RPC & financial privilege regression | 26,045 |
| `scripts/verifyPhase02DurableExecution.ts` | `CORE_REGRESSION` — Critical durable checkout/refund execution regression | 24,439 |
| `scripts/verifyPhase13Regression.ts` | `CORE_REGRESSION` — Master Phase 01–13 launch regression | 24,347 |
| `scripts/verifyInstantClarityEndToEnd.ts` | `CORE_REGRESSION` — Core paid Instant Clarity end-to-end suite | 47,994 |
| `scripts/verifyInstantClarityStabilisation.ts` | `CORE_REGRESSION` — Active Instant Clarity stabilisation regression | 36,924 |
| `scripts/verifyV2Engine.ts` | `CORE_REGRESSION` — Master V2 analytical engine regression | 572,096 |
| `scripts/verifyTransitTracker.ts` | `CORE_REGRESSION` — Active Transit Tracker package verifier | 6,579 |

---

## 2. Consolidated Reference Volumes (`7` files — `107` Archived Scripts)

| Volume | Scripts | Source Bytes | Volume Bytes | Volume Lines | Fence |
| :--- | ---: | ---: | ---: | ---: | :--- |
| `scripts/archive-volumes/VOL_S1A_KERNELS_Q_O_AND_AUDIT.md` | 20 | 803,119 | 817,459 | 18,327 | ````ts` |
| `scripts/archive-volumes/VOL_S1B_DEV_AND_CI_SUITES.md` | 11 | 346,294 | 354,769 | 8,453 | ````ts` |
| `scripts/archive-volumes/VOL_S2_INSTANT_CLARITY_AND_DOSSIER.md` | 14 | 372,570 | 383,402 | 8,955 | ````ts` |
| `scripts/archive-volumes/VOL_S3_KNOWLEDGE_LIBRARY_SUITES.md` | 23 | 801,784 | 818,915 | 20,077 | ````ts` |
| `scripts/archive-volumes/VOL_S4_PLATFORM_PHASES_AND_LAUNCH.md` | 18 | 500,037 | 513,390 | 12,638 | `````ts` |
| `scripts/archive-volumes/VOL_S5_FEATURES_NOTES_TIMETRACKER_PORTRAIT.md` | 10 | 274,066 | 281,830 | 7,127 | ````ts` |
| `scripts/archive-volumes/VOL_S6_COMPANIONS_MISC_AND_HISTORICAL.md` | 11 | 244,705 | 253,068 | 6,082 | ````ts` |

---

## 3. Mandatory Dependency Groups (Restore Together)

- **`q02_audit`:** `scripts/verifyQ02Acceptance.ts` + `scripts/auditVerificationReport.ts` (both in `VOL_S1A`; also reads `6` retained `docs/*.md` files).
- **`knowledge_dryrun`:** `scripts/verifyKnowledgeDryRunRoute.ts` + `scripts/auditKnowledgeCatalogReconciliation.ts` (both in `VOL_S3`).
- All other external dependencies (`scripts/lib/*`, `scripts/fixtures/*`, retained `docs/` specs/JSONs, and retained `supabase/migrations/` files) are permanently local.

---

## 4. Complete Redirect Table (`107` Archived Scripts)

| Original Path | Tier | Volume | Exact Line Range | Bytes | SHA-256 (10) |
| :--- | :--- | :--- | :--- | ---: | :--- |
| `scripts/auditKnowledgeCatalogReconciliation.ts` | `ON_DEMAND` | `VOL_S3_KNOWLEDGE_LIBRARY_SUITES.md` | `46–687` | 23,033 | `4b61a72499` |
| `scripts/auditVerificationReport.ts` | `ON_DEMAND` | `VOL_S1A_KERNELS_Q_O_AND_AUDIT.md` | `43–3081` | 143,165 | `1c5c75ed01` |
| `scripts/benchmarkDev14CrossMode.ts` | `HISTORICAL` | `VOL_S6_COMPANIONS_MISC_AND_HISTORICAL.md` | `34–707` | 26,212 | `e0dc3bfed9` |
| `scripts/benchmarkWestern.ts` | `HISTORICAL` | `VOL_S6_COMPANIONS_MISC_AND_HISTORICAL.md` | `712–1416` | 26,459 | `349a490e83` |
| `scripts/cleanIntelligenceFonts.ts` | `HISTORICAL` | `VOL_S6_COMPANIONS_MISC_AND_HISTORICAL.md` | `1421–1473` | 1,880 | `382ca1fbb1` |
| `scripts/exportPhase2ConfigBundles.ts` | `HISTORICAL` | `VOL_S6_COMPANIONS_MISC_AND_HISTORICAL.md` | `1478–1713` | 9,612 | `340a69d462` |
| `scripts/pocFreeAstroApi.ts` | `HISTORICAL` | `VOL_S6_COMPANIONS_MISC_AND_HISTORICAL.md` | `1718–1768` | 1,797 | `104293fccc` |
| `scripts/sutraBenchmarkVedic.ts` | `HISTORICAL` | `VOL_S6_COMPANIONS_MISC_AND_HISTORICAL.md` | `1773–2595` | 30,249 | `59b5a24943` |
| `scripts/tmp_dev08a_eval.ts` | `HISTORICAL` | `VOL_S6_COMPANIONS_MISC_AND_HISTORICAL.md` | `2600–3155` | 31,594 | `82d00176ec` |
| `scripts/verifyAdaptiveCi.ts` | `ON_DEMAND` | `VOL_S1B_DEV_AND_CI_SUITES.md` | `34–877` | 36,841 | `440c237629` |
| `scripts/verifyAnalyticalDigests.ts` | `ON_DEMAND` | `VOL_S1A_KERNELS_Q_O_AND_AUDIT.md` | `3086–3902` | 41,723 | `5662bb152f` |
| `scripts/verifyAstrologicalIntegrityCheckpoints.ts` | `ON_DEMAND` | `VOL_S1A_KERNELS_Q_O_AND_AUDIT.md` | `3907–4459` | 23,819 | `085306d64a` |
| `scripts/verifyClosureIntegration.ts` | `ON_DEMAND` | `VOL_S1B_DEV_AND_CI_SUITES.md` | `882–1602` | 28,412 | `09a8e481e6` |
| `scripts/verifyCompanionAdaptiveCiPhase2.ts` | `ON_DEMAND` | `VOL_S6_COMPANIONS_MISC_AND_HISTORICAL.md` | `3160–3960` | 30,350 | `754c12eb5c` |
| `scripts/verifyCompanionDirectCiPhase1.ts` | `ON_DEMAND` | `VOL_S6_COMPANIONS_MISC_AND_HISTORICAL.md` | `3965–4588` | 23,336 | `8eb5b25074` |
| `scripts/verifyConsultationInspector.ts` | `ON_DEMAND` | `VOL_S6_COMPANIONS_MISC_AND_HISTORICAL.md` | `4593–5422` | 31,718 | `b3348ba2d2` |
| `scripts/verifyCuratedCatalogue20.ts` | `ON_DEMAND` | `VOL_S2_INSTANT_CLARITY_AND_DOSSIER.md` | `37–268` | 11,081 | `c18ad84e00` |
| `scripts/verifyDev08aClosure.ts` | `ON_DEMAND` | `VOL_S1B_DEV_AND_CI_SUITES.md` | `1607–1992` | 16,988 | `fcfe3e72d5` |
| `scripts/verifyDev08bAcceptance.ts` | `ON_DEMAND` | `VOL_S1B_DEV_AND_CI_SUITES.md` | `1997–2691` | 26,990 | `1bdc60e9cb` |
| `scripts/verifyDev15T01T04.ts` | `ON_DEMAND` | `VOL_S1B_DEV_AND_CI_SUITES.md` | `2696–3574` | 38,657 | `9e0077595a` |
| `scripts/verifyDev16T05T07.ts` | `ON_DEMAND` | `VOL_S1B_DEV_AND_CI_SUITES.md` | `3579–4381` | 31,863 | `89eeab131e` |
| `scripts/verifyDev17T08AndReports.ts` | `ON_DEMAND` | `VOL_S1B_DEV_AND_CI_SUITES.md` | `4386–5253` | 39,429 | `e0679a4ef8` |
| `scripts/verifyDev18AndFinalConsistency.ts` | `ON_DEMAND` | `VOL_S1B_DEV_AND_CI_SUITES.md` | `5258–5682` | 18,444 | `7073596662` |
| `scripts/verifyFootprintMatrixRegression.ts` | `ON_DEMAND` | `VOL_S1A_KERNELS_Q_O_AND_AUDIT.md` | `4464–4789` | 15,362 | `a3f1451b0a` |
| `scripts/verifyInstantClarityCompactVerification.ts` | `ON_DEMAND` | `VOL_S2_INSTANT_CLARITY_AND_DOSSIER.md` | `273–875` | 26,193 | `8ed1b0d230` |
| `scripts/verifyInstantClarityCompletion.ts` | `ON_DEMAND` | `VOL_S2_INSTANT_CLARITY_AND_DOSSIER.md` | `880–2712` | 77,650 | `56b60a8e0a` |
| `scripts/verifyInstantClarityCorrective.ts` | `ON_DEMAND` | `VOL_S2_INSTANT_CLARITY_AND_DOSSIER.md` | `2717–3651` | 38,765 | `a9f517af05` |
| `scripts/verifyInstantClarityPhase1.ts` | `ON_DEMAND` | `VOL_S2_INSTANT_CLARITY_AND_DOSSIER.md` | `3656–3883` | 9,777 | `bcf561a860` |
| `scripts/verifyInstantClarityPhase1Modernization.ts` | `ON_DEMAND` | `VOL_S2_INSTANT_CLARITY_AND_DOSSIER.md` | `3888–4160` | 11,875 | `b52be3e581` |
| `scripts/verifyInstantClarityPhase2.ts` | `ON_DEMAND` | `VOL_S2_INSTANT_CLARITY_AND_DOSSIER.md` | `4165–5178` | 40,424 | `238258ae24` |
| `scripts/verifyInstantClarityPhase2Modernization.ts` | `ON_DEMAND` | `VOL_S2_INSTANT_CLARITY_AND_DOSSIER.md` | `5183–5668` | 19,087 | `5e90b97328` |
| `scripts/verifyInstantClarityPhase3.ts` | `ON_DEMAND` | `VOL_S2_INSTANT_CLARITY_AND_DOSSIER.md` | `5673–6025` | 15,225 | `d000e67d6e` |
| `scripts/verifyInstantClarityRefinement.ts` | `ON_DEMAND` | `VOL_S2_INSTANT_CLARITY_AND_DOSSIER.md` | `6030–6362` | 13,735 | `2ec12fa26d` |
| `scripts/verifyInstantClarityVerificationAndTrace.ts` | `ON_DEMAND` | `VOL_S2_INSTANT_CLARITY_AND_DOSSIER.md` | `6367–7232` | 37,548 | `8555a2123a` |
| `scripts/verifyInstantClarityVerifierFixes.ts` | `ON_DEMAND` | `VOL_S2_INSTANT_CLARITY_AND_DOSSIER.md` | `7237–8182` | 37,717 | `9b16cac7fa` |
| `scripts/verifyK10Acceptance.ts` | `ON_DEMAND` | `VOL_S1A_KERNELS_Q_O_AND_AUDIT.md` | `4794–5403` | 24,799 | `f8e4d0c17e` |
| `scripts/verifyKnowledgeAstrologyLibrary.ts` | `ON_DEMAND` | `VOL_S3_KNOWLEDGE_LIBRARY_SUITES.md` | `692–2637` | 81,093 | `a4504131ef` |
| `scripts/verifyKnowledgeCatalogAndRepair.ts` | `ON_DEMAND` | `VOL_S3_KNOWLEDGE_LIBRARY_SUITES.md` | `2642–3497` | 31,088 | `9a2e1c6455` |
| `scripts/verifyKnowledgeDryRunRoute.ts` | `ON_DEMAND` | `VOL_S3_KNOWLEDGE_LIBRARY_SUITES.md` | `3502–4350` | 29,106 | `c3d3e85244` |
| `scripts/verifyKnowledgeEnhancements.ts` | `ON_DEMAND` | `VOL_S3_KNOWLEDGE_LIBRARY_SUITES.md` | `4355–4951` | 24,399 | `20f5180a00` |
| `scripts/verifyKnowledgePhase1.ts` | `HISTORICAL` | `VOL_S3_KNOWLEDGE_LIBRARY_SUITES.md` | `4956–5194` | 8,829 | `65d4d4b6f6` |
| `scripts/verifyKnowledgePhase1ConditionIntegrity.ts` | `HISTORICAL` | `VOL_S3_KNOWLEDGE_LIBRARY_SUITES.md` | `5199–5767` | 21,610 | `12a7cbfdf1` |
| `scripts/verifyKnowledgePhase1LayerAParity.ts` | `ON_DEMAND` | `VOL_S3_KNOWLEDGE_LIBRARY_SUITES.md` | `5772–6921` | 48,150 | `784ce7ac09` |
| `scripts/verifyKnowledgePhase1PurityFix.ts` | `HISTORICAL` | `VOL_S3_KNOWLEDGE_LIBRARY_SUITES.md` | `6926–7709` | 25,704 | `95f9d789d2` |
| `scripts/verifyKnowledgePhase2.ts` | `HISTORICAL` | `VOL_S3_KNOWLEDGE_LIBRARY_SUITES.md` | `7714–8483` | 28,047 | `5450e2dffd` |
| `scripts/verifyKnowledgePhase21ExactTopic.ts` | `HISTORICAL` | `VOL_S3_KNOWLEDGE_LIBRARY_SUITES.md` | `8488–9400` | 45,028 | `5858cb4e14` |
| `scripts/verifyKnowledgePhase22MyChartAscendant.ts` | `HISTORICAL` | `VOL_S3_KNOWLEDGE_LIBRARY_SUITES.md` | `9405–10023` | 26,189 | `dbe93361b4` |
| `scripts/verifyKnowledgePhase23Parity.ts` | `HISTORICAL` | `VOL_S3_KNOWLEDGE_LIBRARY_SUITES.md` | `10028–11482` | 51,416 | `92b21e3d16` |
| `scripts/verifyKnowledgePhase2Hardening.ts` | `HISTORICAL` | `VOL_S3_KNOWLEDGE_LIBRARY_SUITES.md` | `11487–12050` | 23,773 | `02ba939c3d` |
| `scripts/verifyKnowledgePhase2Retrieval.ts` | `HISTORICAL` | `VOL_S3_KNOWLEDGE_LIBRARY_SUITES.md` | `12055–13305` | 46,006 | `528c57c42c` |
| `scripts/verifyKnowledgePhase3.ts` | `HISTORICAL` | `VOL_S3_KNOWLEDGE_LIBRARY_SUITES.md` | `13310–13626` | 13,155 | `6dc8f8af72` |
| `scripts/verifyKnowledgePhase3Hardening.ts` | `ON_DEMAND` | `VOL_S3_KNOWLEDGE_LIBRARY_SUITES.md` | `13631–14612` | 40,512 | `5a8836681a` |
| `scripts/verifyKnowledgePhase4.ts` | `HISTORICAL` | `VOL_S3_KNOWLEDGE_LIBRARY_SUITES.md` | `14617–14917` | 11,468 | `085d2c7072` |
| `scripts/verifyKnowledgePhase4UiHelpers.ts` | `ON_DEMAND` | `VOL_S3_KNOWLEDGE_LIBRARY_SUITES.md` | `14922–15698` | 31,956 | `947b3430e7` |
| `scripts/verifyKnowledgePhase5.ts` | `HISTORICAL` | `VOL_S3_KNOWLEDGE_LIBRARY_SUITES.md` | `15703–16473` | 30,265 | `e966136e86` |
| `scripts/verifyKnowledgeReconciliationCorpus.ts` | `ON_DEMAND` | `VOL_S3_KNOWLEDGE_LIBRARY_SUITES.md` | `16478–18003` | 65,976 | `66fe494157` |
| `scripts/verifyKnowledgeReconciliationPlanner.ts` | `ON_DEMAND` | `VOL_S3_KNOWLEDGE_LIBRARY_SUITES.md` | `18008–18474` | 19,279 | `ba8c76dcb4` |
| `scripts/verifyKnowledgeStrictApplicability.ts` | `ON_DEMAND` | `VOL_S3_KNOWLEDGE_LIBRARY_SUITES.md` | `18479–20076` | 75,702 | `38f43fb295` |
| `scripts/verifyLifePortrait.ts` | `ON_DEMAND` | `VOL_S5_FEATURES_NOTES_TIMETRACKER_PORTRAIT.md` | `33–820` | 29,668 | `22246bd053` |
| `scripts/verifyLifePortraitPhase2.ts` | `ON_DEMAND` | `VOL_S5_FEATURES_NOTES_TIMETRACKER_PORTRAIT.md` | `825–1632` | 26,477 | `667a25ef40` |
| `scripts/verifyMarkdownRenderer.ts` | `ON_DEMAND` | `VOL_S6_COMPANIONS_MISC_AND_HISTORICAL.md` | `5427–6081` | 31,498 | `1a07d3e82a` |
| `scripts/verifyO01O12Orchestration.ts` | `ON_DEMAND` | `VOL_S1A_KERNELS_Q_O_AND_AUDIT.md` | `5408–6014` | 25,180 | `89183abcbe` |
| `scripts/verifyPhase03ACorrections.ts` | `ON_DEMAND` | `VOL_S4_PLATFORM_PHASES_AND_LAUNCH.md` | `41–1128` | 41,331 | `02a29f57d3` |
| `scripts/verifyPhase03B.ts` | `ON_DEMAND` | `VOL_S4_PLATFORM_PHASES_AND_LAUNCH.md` | `1133–2261` | 44,180 | `bbe10e5f46` |
| `scripts/verifyPhase03Inspector.ts` | `ON_DEMAND` | `VOL_S4_PLATFORM_PHASES_AND_LAUNCH.md` | `2266–3015` | 27,810 | `7c43445dea` |
| `scripts/verifyPhase05ChartActivation.ts` | `ON_DEMAND` | `VOL_S4_PLATFORM_PHASES_AND_LAUNCH.md` | `3020–3763` | 28,271 | `380824e723` |
| `scripts/verifyPhase06Notifications.ts` | `ON_DEMAND` | `VOL_S4_PLATFORM_PHASES_AND_LAUNCH.md` | `3768–4421` | 24,449 | `2fb55c61e0` |
| `scripts/verifyPhase07AccountCentre.ts` | `ON_DEMAND` | `VOL_S4_PLATFORM_PHASES_AND_LAUNCH.md` | `4426–4719` | 12,270 | `a6169de307` |
| `scripts/verifyPhase09DualReading.ts` | `ON_DEMAND` | `VOL_S4_PLATFORM_PHASES_AND_LAUNCH.md` | `4724–4962` | 12,221 | `e8cac6047d` |
| `scripts/verifyPhase11Moments.ts` | `ON_DEMAND` | `VOL_S4_PLATFORM_PHASES_AND_LAUNCH.md` | `4967–5258` | 11,754 | `fe6121f0a4` |
| `scripts/verifyPhase12Performance.ts` | `ON_DEMAND` | `VOL_S4_PLATFORM_PHASES_AND_LAUNCH.md` | `5263–5977` | 28,772 | `829b4a9153` |
| `scripts/verifyPhase1ConsultationIntelligence.ts` | `ON_DEMAND` | `VOL_S4_PLATFORM_PHASES_AND_LAUNCH.md` | `5982–7120` | 46,951 | `b9f38aa06d` |
| `scripts/verifyPhase2CouncilAndStudio.ts` | `ON_DEMAND` | `VOL_S4_PLATFORM_PHASES_AND_LAUNCH.md` | `7125–7553` | 18,748 | `f08685d5d1` |
| `scripts/verifyPhase2DedupAndPersistence.ts` | `ON_DEMAND` | `VOL_S4_PLATFORM_PHASES_AND_LAUNCH.md` | `7558–8197` | 25,250 | `3eb23d26cc` |
| `scripts/verifyPhase3UnifiedWiring.ts` | `ON_DEMAND` | `VOL_S4_PLATFORM_PHASES_AND_LAUNCH.md` | `8202–9193` | 35,268 | `86910c1af9` |
| `scripts/verifyPhase4PortableExport.ts` | `ON_DEMAND` | `VOL_S4_PLATFORM_PHASES_AND_LAUNCH.md` | `9198–9877` | 27,906 | `41341ffce5` |
| `scripts/verifyPhaseB1Enrichment.ts` | `ON_DEMAND` | `VOL_S4_PLATFORM_PHASES_AND_LAUNCH.md` | `9882–10667` | 29,866 | `9aaca50d6b` |
| `scripts/verifyPhaseB2BackendPipeline.ts` | `ON_DEMAND` | `VOL_S4_PLATFORM_PHASES_AND_LAUNCH.md` | `10672–11341` | 27,560 | `99f30baff9` |
| `scripts/verifyPhaseB2DossierAndAdmin.ts` | `ON_DEMAND` | `VOL_S4_PLATFORM_PHASES_AND_LAUNCH.md` | `11346–11948` | 23,168 | `469e579db6` |
| `scripts/verifyPhaseB3DashaAndInsights.ts` | `ON_DEMAND` | `VOL_S4_PLATFORM_PHASES_AND_LAUNCH.md` | `11953–12637` | 34,262 | `3094f23a58` |
| `scripts/verifyQ01Phase1.ts` | `HISTORICAL` | `VOL_S1A_KERNELS_Q_O_AND_AUDIT.md` | `6019–6871` | 33,117 | `b19466c6b2` |
| `scripts/verifyQ01Phase2.ts` | `HISTORICAL` | `VOL_S1A_KERNELS_Q_O_AND_AUDIT.md` | `6876–8225` | 49,188 | `b2be54b381` |
| `scripts/verifyQ02Acceptance.ts` | `ON_DEMAND` | `VOL_S1A_KERNELS_Q_O_AND_AUDIT.md` | `8230–10348` | 97,212 | `749f530d19` |
| `scripts/verifyQ02Phase1.ts` | `HISTORICAL` | `VOL_S1A_KERNELS_Q_O_AND_AUDIT.md` | `10353–10811` | 20,575 | `8d4f85a40f` |
| `scripts/verifyQ02Phase2.ts` | `HISTORICAL` | `VOL_S1A_KERNELS_Q_O_AND_AUDIT.md` | `10816–11359` | 24,621 | `bc09c813ee` |
| `scripts/verifyQ02Phase3.ts` | `HISTORICAL` | `VOL_S1A_KERNELS_Q_O_AND_AUDIT.md` | `11364–12244` | 38,222 | `1f5cfecb71` |
| `scripts/verifyQ02Phase4.ts` | `HISTORICAL` | `VOL_S1A_KERNELS_Q_O_AND_AUDIT.md` | `12249–12658` | 17,591 | `2a5968ae20` |
| `scripts/verifyQ03Phase2.ts` | `HISTORICAL` | `VOL_S1A_KERNELS_Q_O_AND_AUDIT.md` | `12663–13353` | 33,247 | `353d7fb1d0` |
| `scripts/verifyQ03Q04Acceptance.ts` | `ON_DEMAND` | `VOL_S1A_KERNELS_Q_O_AND_AUDIT.md` | `13358–14024` | 28,858 | `e5e67ad19a` |
| `scripts/verifyQ03Q04Phase1.ts` | `ON_DEMAND` | `VOL_S1A_KERNELS_Q_O_AND_AUDIT.md` | `14029–14604` | 26,755 | `4bdb2945f0` |
| `scripts/verifyQ04Phase3.ts` | `ON_DEMAND` | `VOL_S1A_KERNELS_Q_O_AND_AUDIT.md` | `14609–15567` | 46,750 | `1f0a391068` |
| `scripts/verifyQ05Q06Acceptance.ts` | `ON_DEMAND` | `VOL_S1A_KERNELS_Q_O_AND_AUDIT.md` | `15572–17274` | 68,731 | `62a9239bee` |
| `scripts/verifyQ07Q08Acceptance.ts` | `ON_DEMAND` | `VOL_S1A_KERNELS_Q_O_AND_AUDIT.md` | `17279–17960` | 28,858 | `78e0cceb64` |
| `scripts/verifySignatureDossier.ts` | `ON_DEMAND` | `VOL_S2_INSTANT_CLARITY_AND_DOSSIER.md` | `8187–8636` | 19,898 | `6ee14c4599` |
| `scripts/verifySignatureDossierPdf.ts` | `ON_DEMAND` | `VOL_S2_INSTANT_CLARITY_AND_DOSSIER.md` | `8641–8954` | 13,595 | `6e4a6ef597` |
| `scripts/verifySubphase32DashboardAndSnapshots.ts` | `ON_DEMAND` | `VOL_S1B_DEV_AND_CI_SUITES.md` | `5687–6829` | 43,422 | `30be087f96` |
| `scripts/verifySubphase33AToolkitSnapshots.ts` | `ON_DEMAND` | `VOL_S1B_DEV_AND_CI_SUITES.md` | `6834–7586` | 31,084 | `3715a164fd` |
| `scripts/verifySubphase33BVedicAdvanced.ts` | `ON_DEMAND` | `VOL_S1B_DEV_AND_CI_SUITES.md` | `7591–8452` | 34,164 | `158a6702cf` |
| `scripts/verifyTimeTrackerPhase1.ts` | `ON_DEMAND` | `VOL_S5_FEATURES_NOTES_TIMETRACKER_PORTRAIT.md` | `1637–1966` | 13,409 | `dfa5e1120d` |
| `scripts/verifyTimeTrackerPhase2.ts` | `ON_DEMAND` | `VOL_S5_FEATURES_NOTES_TIMETRACKER_PORTRAIT.md` | `1971–2681` | 27,559 | `9da159b8cc` |
| `scripts/verifyTimeTrackerPhase3.ts` | `ON_DEMAND` | `VOL_S5_FEATURES_NOTES_TIMETRACKER_PORTRAIT.md` | `2686–3226` | 21,700 | `faa3774299` |
| `scripts/verifyToolkitGateway.ts` | `ON_DEMAND` | `VOL_S1A_KERNELS_Q_O_AND_AUDIT.md` | `17965–18326` | 15,346 | `0628c32671` |
| `scripts/verifyWorkingNotesBulkIo.ts` | `ON_DEMAND` | `VOL_S5_FEATURES_NOTES_TIMETRACKER_PORTRAIT.md` | `3231–4314` | 42,531 | `341637422a` |
| `scripts/verifyWorkingNotesExecutionDiagnostics.ts` | `ON_DEMAND` | `VOL_S5_FEATURES_NOTES_TIMETRACKER_PORTRAIT.md` | `4319–4973` | 27,102 | `ad45071416` |
| `scripts/verifyWorkingNotesPhase1.ts` | `ON_DEMAND` | `VOL_S5_FEATURES_NOTES_TIMETRACKER_PORTRAIT.md` | `4978–5396` | 17,950 | `6a37981e9e` |
| `scripts/verifyWorkingNotesPhase2.ts` | `ON_DEMAND` | `VOL_S5_FEATURES_NOTES_TIMETRACKER_PORTRAIT.md` | `5401–6419` | 39,807 | `bc336adc1c` |
| `scripts/verifyWorkingNotesPhase3.ts` | `ON_DEMAND` | `VOL_S5_FEATURES_NOTES_TIMETRACKER_PORTRAIT.md` | `6424–7126` | 27,863 | `d98957061f` |

---

## 5. On-Demand Reading & Reconstruction (Zero Extra Permanent Project Files)

- **Read logic only (`0` extra files):**
  ```bash
  grep -n 'SCRIPT_SOURCE_.*verifyWorkingNotesBulkIo.ts' scripts/archive-volumes/VOL_S5_FEATURES_NOTES_TIMETRACKER_PORTRAIT.md
  ```
  Then inspect only `[StartLine, EndLine]` via `view_file`.
- **Execute via external reconstructor (`verification/reconstruct_scripts.py` in package ZIP):**
  ```bash
  python3 /path/to/verification/reconstruct_scripts.py --volumes-dir ./scripts/archive-volumes --out-dir ./scripts --script verifyWorkingNotesBulkIo.ts
  python3 /path/to/verification/reconstruct_scripts.py --volumes-dir ./scripts/archive-volumes --out-dir ./scripts --group q02_audit
  ```
  *Safety:* Never overwrites a modified local script unless `--force` is passed.
- **Execute with zero external utility (one-liner extraction from volume):** Parse the `SCRIPT_SOURCE_START` byte offset/length with `python3 -c` or ask the founder to upload the original `.ts` file from external `archive/scripts/`.
- **If an archived script is legitimately updated:** Update its volume block + SHA-256 + bytes + line range + this index, verify round-trip equality, and hand the updated `.ts` to the founder for external archive sync. Never discard modifications or weaken assertions.
