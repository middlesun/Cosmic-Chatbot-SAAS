# Chart Intelligence — Verification Inventory & Baseline Ledger

> **Evidentiary Rule (`AGENTS.md` §5.2):** Preserve strict separation between `VERIFIED_OFFLINE`, `IMPLEMENTED` / `UNVERIFIED_OFFLINE`, `HISTORICAL_REPORT`, and `UNRESOLVED` / `UNVERIFIED_EXTERNAL`. Do **not** fabricate missing tests or run unapproved live provider/OpenRouter API calls.

---

## 1. Script & Fixture Inventory (`73` Verification Files + `7` Fixtures)

Located across `/scripts/` (`72` files incl. `fixtures/` & `lib/`) and `/server/scripts/verifyAstroSage.ts`:

### A. Core Operational, Bundle & Architecture Verification
- `scripts/verifyOperationalFixes.ts` *(verified through `C2-D` `14/14`; **currently broken in `C3` block lines `4959–5356` and excluded in `tsconfig.json`**)*
- `scripts/verifyCloudflareOptimizations.ts` (`C0–C2` & `I2` Worker bundle / query optimization audit)
- `scripts/verifyAnalyticalEquivalence.ts` (`gzip_b64_v1` decompressed snapshot equivalence — verified on `partial_bridged` fixtures; `full_canonical` `UNRESOLVED`)
- `scripts/verifyPhase2SnapshotIsolation.ts` (natal vs temporal vs metadata freshness isolation)
- `scripts/verifyProductionBudgets.ts` (`<= 450 KB` compressed natal payload cap + Worker/DB budgets)
- `scripts/auditVerificationReport.ts` (extended 10-chart audit Areas 1–12)
- `scripts/runPreparationWorker.ts` & `scripts/lib/{cliEnv,snapshotArtifactBuilder}.ts`

### B. V2, Analytical Kernel (`K/Q/T/R`), Toolkit & Orchestration Suites
- `scripts/verifyV2Engine.ts` *(reports pre-existing `cross_endpoint_vedic_ephemeris_delta: matched=9, maxDelta=1.0352° (Rahu)` discrepancy on fixture run)*
- `server/scripts/verifyAstroSage.ts` (3-chart AstroSage comparison)
- `scripts/verifyQ01Phase1.ts`, `scripts/verifyQ01Phase2.ts`
- `scripts/verifyQ02Phase1.ts`–`Phase4.ts`, `scripts/verifyQ02Acceptance.ts`
- `scripts/verifyQ03Q04Phase1.ts`, `scripts/verifyQ03Phase2.ts`, `scripts/verifyQ04Phase3.ts`, `scripts/verifyQ03Q04Acceptance.ts` *(note: prior `134/134` pass bypasses defective `Q03` `N06`/`structural_density` path due to `q01Normalization.ts` gating)*
- `scripts/verifyQ05Q06Acceptance.ts`, `scripts/verifyQ07Q08Acceptance.ts`
- `scripts/verifyDev08aClosure.ts`, `scripts/verifyDev08bAcceptance.ts`, `scripts/tmp_dev08a_eval.ts`
- `scripts/verifyK10Acceptance.ts`
- `scripts/verifyDev15T01T04.ts`, `scripts/verifyDev16T05T07.ts`, `scripts/verifyDev17T08AndReports.ts`, `scripts/verifyDev18AndFinalConsistency.ts`
- `scripts/verifyToolkitGateway.ts` (`AT01–AT08`, `82` registered interfaces)
- `scripts/verifyO01O12Orchestration.ts`, `scripts/verifyClosureIntegration.ts`, `scripts/verifyConsultationInspector.ts`

### C. Consultation, Consumer, Knowledge & Insights Verification
- `scripts/verifyPhase1ConsultationIntelligence.ts`, `scripts/verifyPhase2CouncilAndStudio.ts`, `scripts/verifyPhase03ACorrections.ts`, `scripts/verifyPhase03B.ts`
- `scripts/verifyPhaseB1Enrichment.ts`, `scripts/verifyPhaseB2BackendPipeline.ts`, `scripts/verifyPhaseB2DossierAndAdmin.ts`, `scripts/verifyPhaseB3DashaAndInsights.ts`
- `scripts/verifyKnowledge*.ts` (`12` Knowledge/Videos phase & strict applicability suites)
- Benchmarks & helpers: `scripts/benchmarkDev14CrossMode.ts`, `scripts/benchmarkWestern.ts`, `scripts/sutraBenchmarkVedic.ts`, `scripts/pocFreeAstroApi.ts`, `scripts/cleanIntelligenceFonts.ts`, `scripts/exportPhase2ConfigBundles.ts`, `scripts/backfillSnapshots.ts`

### D. Sanitized Reference Fixtures (`scripts/fixtures/`)
- `scripts/fixtures/freeastroapi-v2-synthetic-layer-a-sanitized.json` (`C2-D` genuine `3/4`-endpoint synthetic capture; `vedic_kp` `429` absent; `233,650 B` raw / `29,775 B` gz)
- `scripts/fixtures/freeastroapiExportAdapter.ts`
- `scripts/fixtures/v2-offline-verification-fixtures.json`
- `scripts/fixtures/astroway-chris4-sanitized.json`
- `scripts/fixtures/charts/chris-3-birth-chart_0f73e755.json`
- `scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json`
- `scripts/fixtures/charts/chris-new-birth-chart_c00320ea.json`

---

## 2. Recorded Baselines vs. Active Discrepancies & Pending Tests

| Status Category | Exact Items |
|---|---|
| **`VERIFIED_OFFLINE` (Latest Accepted Anchor)** | `C0` (`877/877` baseline match), `C1` (`11/11` `verifyOperationalFixes.ts`), `C2-B` (`12/12`), `C2-C` (`13/13`), `C2-D` (`14/14` + `verifyCloudflareOptimizations` + `esbuild worker.prep.ts` + `tsc --noEmit` + `vite build` prior to `C3` additions). |
| **Runtime Build Status (`2026-12-12`)** | `npm run build` (`vite build`) and `npm run lint` (`tsc --noEmit` with `scripts/verifyOperationalFixes.ts` excluded in `tsconfig.json`) pass with `0` errors. |
| **Broken / `UNRESOLVED` Offline Tests** | 1. `scripts/verifyOperationalFixes.ts` (`testC3CanonicalBridgeRateLimitAndFreshness`, lines `4959–5356`): `makeMockDb` undefined, positional signature mismatches, stale assertion paths. <br> 2. `scripts/verifyV2Engine.ts`: `cross_endpoint_vedic_ephemeris_delta` fails (`maxDelta=1.0352°` on Rahu). |
| **Pending Closure Before `C4`** | `C3.2` live `/api/v2/vedic/kp` bounded capture + schema check; repairing `testC3CanonicalBridgeRateLimitAndFreshness` and removing its `tsconfig.json` exclusion. |
| **Pending Downstream Checkpoints** | `C4` (`Q03` reachable `N06` post-`G01–G10` tests), `C5` (full-canonical downstream parity across `K/Q/T/AT/O`), `C6` (all 14 pillars + 4 consumer widgets UI QA), `C8` (live `workerd` `128 MB` telemetry), `DEV22` (`JHora`/`PyJHora`/`Swiss Ephemeris` external parity & prospective longitudinal validation). |
