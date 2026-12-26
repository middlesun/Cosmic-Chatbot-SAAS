# Volume 02 — Implementation Approval Directive & Formal Kernel Specs K05–K09

> **Volume ID:** `VOL_02`  
> **Volume Path:** `docs/volumes/VOL_02_KERNEL_SPECS_K05_K09_AND_DIRECTIVE.md`  
> **Authority / Status:** AUTHORITATIVE_DESIGN_SPEC (Cited in analytical kernel & toolkit source comments)  
> **Prepared:** `2026-12-26T13:34:51Z` (deterministic raw-byte consolidation; **zero summarisation or edits**)  
> **Freeze Notice:** Verbatim reference archive. Do **not** edit historical sections in place; record current changes in active living docs (`PROJECT_STATUS.md`, `DEVELOPMENT_PLAN.md`, changelogs, or issue registers).

Verbatim preservation of the 2026-12-05 Implementation Approval Directive and formal K05–K09 design specifications. Historical code comments referencing original paths resolve here via DOCS_INDEX.md.

## Table of Contents & Source Registry

| Anchor | Original Path | Status | Bytes | Lines | EOL | End NL | SHA-256 (12) | Notes |
| :--- | :--- | :--- | ---: | ---: | :--- | :--- | :--- | :--- |
| `VOL02-DIR` | `docs/specs/CosmicCouncil_Implementation_Approval_Directive_2026-12-05.md` | `AUTHORITATIVE_DIRECTIVE` | 29,665 | 794 | `LF` | no | `cbcbfc1c27b6` | Code comment refs: server/services/analyticalToolkit/types.ts, server/services/analyticalKernel/k10Types.ts |
| `VOL02-K05-SPEC` | `docs/specs/CosmicCouncil_K05_Interaction_Intelligence_v1.0_a2e3163d.md` | `AUTHORITATIVE_DESIGN_SPEC` | 35,363 | 415 | `LF` | yes | `a2e3163de72e` | Code comment refs: server/services/analyticalKernel/k05Engine.ts, k05Types.ts |
| `VOL02-K06-SPEC` | `docs/specs/CosmicCouncil_K06_Structural_Intelligence_v1.0_a790887e.md` | `AUTHORITATIVE_DESIGN_SPEC` | 33,487 | 425 | `LF` | yes | `a790887e8b44` | Formal K06 Structural Intelligence specification |
| `VOL02-K07-SPEC` | `docs/specs/CosmicCouncil_K07_Conflict_Intelligence_v1.0_8e4a84a1.md` | `AUTHORITATIVE_DESIGN_SPEC` | 42,313 | 684 | `LF` | yes | `8e4a84a15079` | Code comment refs: server/services/analyticalKernel/k07Types.ts, k07ClassificationAndMath.ts |
| `VOL02-K08-SPEC` | `docs/specs/CosmicCouncil_K08_Deliverability_Intelligence_v1.0.md` | `AUTHORITATIVE_DESIGN_SPEC` | 54,592 | 935 | `LF` | yes | `5ae8df50a9e8` | Formal K08 Deliverability Intelligence specification |
| `VOL02-K09-SPEC` | `docs/specs/CosmicCouncil_K09_Temporal_Intelligence_v1.0.md` | `AUTHORITATIVE_DESIGN_SPEC` | 55,706 | 861 | `LF` | yes | `e74d5cb689e2` | Formal K09 Temporal Intelligence specification |

## Targeted Reading Instructions

Use this volume's `DOC_SOURCE_START` / `DOC_SOURCE_END` sentinel markers for fast, low-context reads (AI Studio `view_file` caps single calls at 46,080 bytes / 1,600 lines):

```bash
grep -n 'DOC_SOURCE_' docs/volumes/VOL_02_KERNEL_SPECS_K05_K09_AND_DIRECTIVE.md
```

Then open only the `[StartLine, EndLine]` window between the matching `START` and `END` markers.

---

## Verbatim Consolidated Source Documents

<!-- DOC_SOURCE_START path="docs/specs/CosmicCouncil_Implementation_Approval_Directive_2026-12-05.md" anchor="VOL02-DIR" sha256="cbcbfc1c27b613a4d3c10c7b59a54f6b616574d24ce7b8b24e2ec6a6220a3f52" bytes="29665" lines="794" line_endings="LF" trailing_newline="false" utf8_bom="false" status="AUTHORITATIVE_DIRECTIVE" -->
# CosmicCouncil — Final Foundational Development
## Implementation Approval & Execution Directive

Your consolidated repository reconciliation and optimised Batch 0–E implementation strategy are approved, subject to the architectural requirements, development priorities and execution directives below.

This is intended to be our final major foundational development phase before comprehensive verification, calibration, optimisation, product refinement, visual enhancement and commercial launch.

Our objective is to complete the entire previously specified analytical architecture with maximum reuse of existing infrastructure, minimum redundant development and no unnecessary expansion of scope.

---

# 1. Fundamental Development Principle

**The correctness of the input data and the correctness of the intelligence processing that data are two different problems.**

This distinction must govern all remaining development decisions.

We are willing to temporarily accept limitations in the quality, precision, completeness and independent verification of underlying astronomical and classical astrological data.

We are not willing to compromise the correctness, completeness or structural integrity of the proprietary intelligence that processes that data.

Our current priority is to establish a complete, robust, extensible and operational analytical architecture.

Underlying chart data can subsequently be improved through:

- More accurate astronomical calculations.
- Improved classical astrological calculation modules.
- Alternative or premium API providers.
- Higher-precision ephemeris sources.
- Independent mathematical verification.
- Improved source normalisation.
- Reconciliation of methodological conventions.

These improvements must not require fundamental redevelopment of our proprietary analytical intelligence.

The architecture must be capable of processing better input data automatically and correctly when it becomes available.

**Input quality is upgradeable. Architectural integrity is non-negotiable.**

---

# 2. Approved Implementation Sequence

Proceed with the following consolidated development sequence:

| Batch | Development scope |
|---|---|
| Batch 0 | Architectural Readiness & Dependency Assessment |
| Batch A | K10, Analytical Toolkit, Shared Gateway & Entity Contracts |
| Batch B | Adaptive Orchestration, Intelligent Astrologers, Shared Runtime & DEV08-B Closure |
| Batch C | T01–T04 Dynamic Analytical Engine |
| Batch D | T05–T08 Advanced Timing Intelligence & Reports Backend |
| Batch E | Unified Product Integration & Foundational Acceptance |

Your proposed architectural optimisations are approved, including:

- Early alignment of temporal contracts.
- Parallel development of genuinely independent systems.
- Early Embedded Chart Explorer integration.
- Reuse of existing Council investigation infrastructure.
- Shared analytical contracts and execution infrastructure.
- Consolidation of compatible development requirements.
- Reuse of existing verification fixtures and test infrastructure.

Retain the original DEV, K, Q, T, AT and O identifiers for requirements traceability.

The implementation sequence may be further optimised where justified by actual dependencies, provided no substantive analytical requirement is lost.

---

# 3. Architectural Independence From Input Data

Maintain a strict separation between the following architectural layers:

```text
ASTRONOMICAL & CLASSICAL DATA SOURCES
    FreeAstroAPI
    AstroWay
    Local Calculation Modules
    Future Premium Providers
                |
                v
CANONICAL DATA & NORMALISATION LAYER
    Data Contracts
    Units & Conventions
    Source Provenance
    Verification Status
    Versioning
                |
                v
PROPRIETARY ANALYTICAL INTELLIGENCE
    K01–K10
    Q01–Q08
    T01–T08
                |
                v
SHARED ANALYTICAL TOOLKIT
    82 Analytical Interfaces
                |
                v
ADAPTIVE INVESTIGATION & ORCHESTRATION
    O01–O12
    Independent Investigations
    Counter-Analysis
    Adjudication
    REFINE
                |
                v
UNIFIED PRODUCT EXPERIENCES
    Chart Intelligence
    Timing Intelligence
    Chart Analysis
    AI Astrologers
    Intelligent Reports
    Embedded Chart Explorer
```

The proprietary analytical intelligence must not depend directly on provider-specific response structures or undocumented provider assumptions.

Provider-specific differences must be handled through the canonical data and normalisation layer.

When an underlying calculation or data source is improved, the architecture must support:

- Recompilation of affected canonical chart records.
- Identification of affected analytical dependencies.
- Appropriate cache invalidation.
- Regeneration of dependent intelligence.
- Reassessment of affected analytical conclusions.
- Preservation of historical versions and provenance.
- Consistent updated results across all product consumers.

For example, replacing a planetary strength calculation must not require rewriting Planetary Health Intelligence, Contextual Evidence Authority, Structural Intelligence, Functional Deliverability or Timing Intelligence.

These systems must correctly consume the revised canonical evidence.

---

# 4. Revised Batch 0 — Architectural Readiness

Batch 0 is no longer intended to be an exhaustive mathematical certification exercise.

Its primary purpose is to establish whether the existing infrastructure is sufficiently sound to support the remaining foundational development.

Review the outstanding DEV07 verification requirements, DEV08-A regression requirements, migration status, shared contracts and temporal dependencies.

However, do not allow unresolved input-data quality issues to unnecessarily delay independent development.

## 4.1 Non-blocking input-data limitations

The following must not become global blockers:

- Pending independent astronomical verification.
- Planetary longitude precision discrepancies.
- Shadbala numerical discrepancies.
- Bhavabala numerical discrepancies.
- Differences between existing calculation providers.
- Missing premium reference datasets.
- Incomplete external reference fixtures.
- Limited historical or future ephemeris availability.
- Unresolved provider selection.
- Pending reconciliation of legitimate methodological conventions.
- Pending empirical predictive evaluation.

Record these limitations in the existing verification and governance registers.

Continue development wherever the relevant analytical architecture can be implemented and tested using suitable data and clearly documented assumptions.

Do not repeatedly investigate the same input-data discrepancy unless it reveals a material architectural defect or prevents meaningful implementation of the affected mechanism.

## 4.2 Mandatory architectural correctness

The following are not subject to the same leniency:

- Canonical data contracts.
- Entity identity and relationships.
- Evidence identity and independence.
- Evidence lineage and provenance.
- Contextual evidence authority.
- Dependency graph correctness.
- Interaction and modification logic.
- Reinforcement and cancellation mechanisms.
- Structural analysis.
- Conflict detection and reconciliation.
- Functional pathway and deliverability logic.
- Temporal interval calculations.
- Activation and propagation logic.
- Multi-method convergence.
- Investigation and adjudication.
- REFINE.
- Analytical memory integrity.
- Chart-version consistency.
- Cache invalidation and recomputation.
- Authorisation and profile isolation.
- Runtime execution integrity.

Confirmed defects in these areas must be corrected before accepting the affected functionality.

A more accurate API cannot compensate for incorrect downstream intelligence.

## 4.3 Localised rather than global blocking

Where a particular capability cannot be completed because a required input is unavailable, isolate the affected dependency.

Continue all unrelated development.

Do not suspend an entire development batch because one component has an unresolved external data requirement.

---

# 5. Input-Data Governance

Temporary tolerance of input-data limitations does not authorise fabricated data, silent approximations or misleading analytical results.

The system must distinguish between:

- Verified data.
- Provisionally accepted data.
- Method-dependent data.
- Conflicting source data.
- Incomplete data.
- Unavailable data.
- Invalid data.

Preserve appropriate metadata concerning source, version, conventions, precision, verification status and known limitations.

Where input uncertainty materially affects downstream intelligence, propagate that limitation through the relevant analytical records.

Do not convert uncertain inputs into apparently definitive analytical conclusions.

Do not substitute zero for missing values.

Do not silently combine incompatible chart conventions or provider results.

Do not allow provisional input quality to become an excuse for defective analytical mechanisms.

The architecture should process valid supplied inputs correctly, identify invalid or insufficient inputs and explicitly communicate when a conclusion cannot be established.

---

# 6. Quantitative Intelligence Governance

Preserve the existing canonical composite restrictions.

Do not arbitrarily resolve OAR-09, introduce unapproved AHI weights or establish unsupported proprietary coefficients merely to produce attractive numerical scores.

Continue developing and integrating:

- Multidimensional planetary assessments.
- Planetary Health Intelligence.
- Ascendant Health Intelligence.
- Planetary Authority Intelligence.
- Yoga Strength Intelligence.
- Dosha Severity Intelligence.
- House Intelligence.
- Comparative analytical profiles.
- Structural and functional assessments.
- Evidence dependability.
- Sensitivity and robustness analysis.

Where composite weighting remains unapproved, preserve the underlying dimensions and component measurements.

Ensure the computational architecture supports subsequent calibration without requiring redesign.

Distinguish implementation correctness from model calibration.

A mathematically correct implementation of an unvalidated model must not be represented as an empirically validated assessment.

---

# 7. Timing Intelligence — Development Without Provider Dependency

Complete the T01–T08 architecture without unnecessarily waiting for premium ephemeris acquisition.

Where comprehensive live astronomical data is unavailable, use suitable existing datasets, verified reference fixtures, explicitly identified synthetic test cases and provider-independent contracts.

Synthetic fixtures may be used to test analytical mechanisms, but must never be represented as actual astronomical observations.

Develop the complete temporal intelligence mechanisms wherever technically possible, including:

- Canonical temporal states.
- Planetary period intelligence.
- Period-lord deliverability.
- Transit contacts and interaction networks.
- Retrograde episodes.
- Exact-contact and stationary-point detection.
- Temporal qualification.
- Yoga and Dosha activation.
- Natal–temporal alignment.
- Dynamic life-domain profiles.
- Emergent life phases.
- Multi-method timing convergence.
- Event-specific timing windows.
- Action-specific timing investigations.
- Temporal adjudication.
- Historical correspondence.
- Prospective investigation records.

The temporal mechanisms must correctly process valid astronomical and astrological inputs when supplied.

Missing astronomical data must produce explicit limitations rather than invented positions, velocities, contacts, stations, events or timing windows.

Distinguish between:

1. Architecture implemented.
2. Mechanism verified against fixtures.
3. Live data provider integrated.
4. Operational end-to-end functionality.
5. Independently verified numerical accuracy.

Do not confuse these different completion levels.

## 7.1 Ephemeris feasibility investigation

Investigate the feasibility of existing and alternative ephemeris sources in parallel with foundational development.

Consider:

- FreeAstroAPI.
- AstroWay.
- Cached ephemeris series.
- Local or WASM calculation engines.
- Future premium astronomical data providers.

Evaluate date coverage, planetary coverage, velocities, retrograde information, exact contacts, precision, conventions, API consumption, rate limits, multi-year scan feasibility, commercial licensing and Cloudflare Workers compatibility.

Do not introduce new paid dependencies or undertake a major provider migration without approval.

Do not make final provider selection a prerequisite for developing provider-independent temporal intelligence.

---

# 8. Architectural Reuse & Implementation Efficiency

A substantial portion of the required intelligence already exists within the current repository.

Maximise reuse of:

- Foundational Chart Engine V2.
- K01–K09.
- Q01–Q08.
- Existing evidence repositories.
- Analytical rule registries.
- Dependency graphs.
- Structural and functional analytical records.
- Chart Intelligence backend.
- Existing caching and lineage infrastructure.
- Council parallel investigation infrastructure.
- Companion V2 configuration architecture.
- Existing memory systems.
- Existing authentication, billing and profile infrastructure.
- Existing Chart Intelligence UI components.

In particular:

- T01–T08 must extend the existing analytical kernel and K09.
- T08 must extend K10 rather than establish a separate adjudication engine.
- O01–O12 must coordinate existing analytical capabilities rather than duplicate them.
- The Analytical Toolkit must expose shared intelligence through a unified gateway.
- Reports must consume existing intelligence rather than introduce a separate calculation engine.
- Individual AI astrologers must consume shared intelligence while retaining independent analytical policies.

Preserve the distinction between logical analytical capabilities and software components.

Multiple logical capabilities may be implemented through a shared computational mechanism.

We require the complete intelligence, not unnecessary multiplication of services, engines or modules.

---

# 9. K10 — Investigation & Adjudication Intelligence

Implement the complete K10 architecture in accordance with the original specification.

Preserve the distinction between:

- Question framing.
- Analytical planning.
- Independent investigation.
- Evidence retrieval.
- Evidence authority.
- Counter-analysis.
- Contradiction reconciliation.
- Analytical convergence.
- Adjudication.
- REFINE.
- Final expression.

REFINE must not become a superficial summarisation of previous AI responses.

It must be capable of reassessing original evidence, identifying duplicated mechanisms, challenging assumptions, resolving or preserving contradictions, revising interpretations and rejecting unsupported conclusions.

Maintain explicit distinctions between established findings, conditional findings, unresolved findings and unsupported interpretations.

Analytical sophistication must come from the correctness and depth of the investigative process, not merely from additional AI calls.

---

# 10. Analytical Toolkit — Completeness & Shared Execution

Implement the complete catalogue of 82 named analytical interfaces through the shared analytical gateway.

Reuse existing computational intelligence wherever available.

Do not create 82 independent calculation engines.

Maintain capability discovery, access control, execution governance, evidence lineage, version consistency, caching, diagnostics and explicit limitation reporting.

Distinguish the following completion statuses:

| Status | Meaning |
|---|---|
| Registered | Interface exists |
| Implemented | Functional logic exists |
| Verified | Behaviour and outputs have been tested |
| Integrated | Available to authorised consumers |
| Operational | Successfully exercised through the intended runtime |
| Input-limited | Mechanism implemented but dependent on unavailable or provisional source data |
| Deferred | Explicitly approved postponement |

Registration alone does not constitute implementation.

An interface returning `unavailable` without an implemented analytical mechanism does not constitute foundational completion.

Where a tool is input-limited, establish precisely which mechanism is implemented, how it has been verified and which external data dependency remains outstanding.

At foundational completion, all 82 interfaces must be accounted for individually.

---

# 11. Adaptive Investigation & Runtime Architecture

Implement the complete O01–O12 Adaptive Investigation & Tool Orchestration architecture.

All four analytical execution modes are approved:

- single_pass
- tool_assisted
- adaptive_multipass
- comprehensive

Preserve backward compatibility with existing persisted configuration.

Execution mode and investigation depth must remain independent concepts.

Implement D0–D5 adaptive investigation depth according to the original specification.

An advanced execution mode must not automatically trigger an unnecessarily extensive investigation for a simple question.

Govern independently:

- Analytical AI calls.
- Deterministic tool calls.
- Retrieval depth.
- Token consumption.
- Execution time.
- Cost.
- Cancellation.
- Evidence sufficiency.
- Investigation stopping conditions.

Analytical call budgets are indicative ranges or ceilings, not mandatory call counts.

Preserve progressive retrieval, independent investigations, bounded exploration, counter-analysis and REFINE.

The objective is to perform the least extensive investigation sufficient to establish a well-supported answer, while allowing substantially deeper investigations where warranted.

---

# 12. Individual Astrologer Independence

A unified analytical runtime must not homogenise our AI astrologers.

Preserve genuinely independent:

- Methodological preferences.
- Investigation strategies.
- Analytical priorities.
- Evidence emphasis.
- Refinement philosophies.
- Depth preferences.
- Intellectual approaches.
- Astrological memory.
- Response expression.

Implement the five global analytical instruction layers and individual analytical philosophies according to the agreed architecture.

Reuse the existing Council parallel-investigation infrastructure without imposing its fixed methodology on every individual astrologer.

Shared intelligence must establish common computational integrity, not uniform interpretation.

**Shared facts. Independent minds.**

**Consistency in analytical rigour. Diversity in analytical thought.**

---

# 13. AI Model Configuration & Commercial Governance

Make analytical-stage model assignments configurable.

Preserve independent controls for:

- Question framing.
- Investigation.
- Counter-analysis.
- REFINE.
- Response synthesis.
- Memory extraction.

Use suitable existing configured models initially.

Do not permanently hardcode a model hierarchy before comparative DEV14 evaluation.

Capture actual usage, latency, token consumption and execution costs for subsequent optimisation.

Do not change existing commercial credit pricing without approval.

Do not introduce new paid dependencies without approval.

---

# 14. Existing Profiles & Chart Versioning

Implement lazy, non-destructive, credit-free V2 migration or enrichment.

Preserve original birth data, user information, life context and historical analytical records.

Ensure that all analytical consumers resolve consistent chart versions and analytical snapshots.

This includes:

- Chart Intelligence.
- Timing Intelligence.
- Chart Analysis.
- Individual AI Astrologers.
- Intelligent Reports.
- Embedded Chart Explorer.
- Contextual Chart Referencing.

Support regeneration when foundational data, source providers, calculation conventions or analytical models are upgraded.

Do not silently mix incompatible legacy and V2 analytical results.

Where legacy fallback remains necessary, preserve explicit disclosure and appropriate provenance.

Do not charge customers for an internal architectural upgrade.

---

# 15. Unified Product Integration

Close the existing separation between the legacy production analytical environment and the new V2 analytical intelligence.

All major product experiences must ultimately consume the same canonical intelligence and shared analytical backend.

Complete functional integration of:

- Chart Intelligence.
- Timing Intelligence.
- Chart Analysis.
- Individual AI Astrologers.
- Intelligent Reports.
- Embedded Chart Explorer.
- Bidirectional Contextual Chart Referencing.
- Existing Timing Radar, where applicable.

Preserve existing user functionality and data.

Avoid unnecessary UI redesign during foundational development.

The objective at this stage is functional completeness, consistent analytical access and correct integration.

Extensive visual refinement, roster expansion, commercial packaging and launch preparation will follow.

---

# 16. Historical & Prospective Evaluation

Implement the T08 infrastructure for:

- Historical anchors.
- Known-event investigations.
- Blind investigations.
- Non-event records.
- Bitemporal reconstruction.
- Prospective analytical records.
- Timing evaluation.
- Methodological comparison.
- Sensitivity assessment.
- Subsequent empirical research.

The longitudinal 1,000+ chart research programme remains post-foundational.

We are not currently attempting to establish statistically validated predictive accuracy.

Do not confuse analytical confidence, evidence convergence or internal astrological scores with empirically established event probabilities.

The infrastructure must support rigorous future evaluation without requiring substantial redevelopment.

---

# 17. Requirements Traceability

Maintain a persistent requirements traceability register covering all substantive requirements from:

- K10.
- T01–T08.
- AT01–AT08.
- O01–O12.
- Associated integration requirements.
- Outstanding DEV08 requirements.
- Previously agreed analytical governance requirements.

Preserve the detailed mechanisms, analytical products and named tool interfaces from the original specifications.

Map multiple logical requirements to shared implementation components where appropriate.

For every substantive requirement, record:

- Requirement identifier.
- Implementation location.
- Reused infrastructure.
- Implementation status.
- Verification status.
- Integration status.
- Outstanding input-data dependencies.
- Known limitations.
- Explicitly approved deferrals.

Do not silently omit requirements because their underlying infrastructure is shared.

Do not create another enormous theoretical master specification.

Maintain practical implementation traceability within the repository.

---

# 18. Verification Strategy

We require meaningful verification throughout foundational development.

However, distinguish the following verification categories.

## A. Input-data verification

This concerns the accuracy, precision and completeness of astronomical and classical astrological source data.

Comprehensive independent reconciliation may continue during the subsequent verification and optimisation phase.

## B. Analytical mechanism verification

This concerns whether the proprietary intelligence correctly processes supplied inputs according to its defined rules and architecture.

This is mandatory during foundational development.

## C. Integration verification

This concerns whether analytical records, tools, AI investigations, dashboards and other product consumers interact correctly.

This is mandatory during foundational development.

## D. Calibration and empirical evaluation

This concerns proprietary weighting, analytical model performance, methodological effectiveness and real-world predictive validity.

This will be addressed systematically during subsequent evaluation.

Do not use the postponement of input-data verification as justification for postponing analytical mechanism verification.

Use appropriate deterministic fixtures, boundary tests, contradiction cases, missing-data cases, dependency tests, version-change tests and integration tests.

Specifically verify that replacing or correcting underlying input data results in correct downstream recomputation without architectural changes.

Run targeted tests during development and comprehensive regression tests at meaningful integration gates.

---

# 19. Development Efficiency & Resumable Execution

Use the existing phased development protocol, optimised for fewer development cycles.

- Reuse the completed repository reconciliation.
- Avoid repeatedly scanning unchanged modules.
- Reuse existing contracts and test fixtures.
- Consolidate compatible implementation requirements.
- Parallelise genuinely independent work.
- Establish persistent implementation checkpoints.
- Persist verification results.
- Use targeted regression testing.
- Fix confirmed defects rather than repeatedly rewriting accepted modules.
- Avoid unnecessary theoretical documentation.
- Avoid speculative feature expansion.

Where long-running verification scripts exceed execution limits, split them into resumable sections and persist results.

Do not repeatedly restart completed portions of an audit.

Do not introduce placeholder intelligence merely to satisfy completion statistics.

Do not reduce analytical requirements to accelerate development.

Our objective is fewer redundant development cycles, not fewer capabilities.

---

# 20. Foundational Completion Criteria

Foundational development may be considered complete when:

1. The agreed K10 architecture is implemented and verified.
2. All 82 analytical interfaces are individually accounted for.
3. The shared analytical gateway is operational.
4. O01–O12 orchestration is implemented.
5. All four analytical execution modes are supported.
6. Individual astrologer analytical independence is preserved.
7. T01–T08 mechanisms are implemented and structurally verified.
8. Existing product experiences consume consistent shared intelligence.
9. Chart-version consistency and recomputation are established.
10. Embedded Chart Explorer and Contextual Chart Referencing are functionally integrated.
11. Reports consume the shared analytical backend.
12. Historical and prospective evaluation infrastructure is available.
13. Analytical mechanism and integration tests pass.
14. No unresolved material architectural, security or data-integrity defects remain.
15. Outstanding source-data limitations are explicitly documented and isolated.
16. Requirements traceability establishes that no substantive requirement has been silently abandoned.

An unresolved input-data dependency may remain at foundational completion where the analytical mechanism is fully implemented, appropriately tested and capable of operating correctly when valid inputs become available.

This must be explicitly recorded as an input-limited capability, not represented as fully operational production functionality.

Foundational completion is not equivalent to commercial release approval.

Adequate input-data accuracy, operational verification, security, performance and customer-facing reliability remain mandatory before authoritative results are released to paying customers.

---

# 21. Immediate Execution Authorisation

Proceed with Batch 0 under the revised architectural-readiness policy.

Continue into Batch A as soon as the relevant architectural prerequisites are established.

Do not wait for perfect astronomical or classical astrological input-data accuracy.

Where appropriate, proceed with independent work in subsequent batches while external data dependencies are being investigated.

No additional extensive planning cycle is required.

Seek approval only for:

- Material architectural changes.
- Unresolved defects that make the affected analytical implementation fundamentally unsound.
- New paid dependencies.
- Destructive or irreversible migrations.
- Proposed scope reductions.
- Material changes to established analytical requirements.
- Production deployment.

At the completion of each batch, provide a concise implementation report covering:

- Requirements completed.
- Existing infrastructure reused.
- New functionality implemented.
- Verification results.
- Integration status.
- Outstanding input-data limitations.
- Outstanding architectural defects.
- Readiness for the next batch.

Keep input-data limitations and architectural defects explicitly separated in all progress reports.

---

# 22. Final Development Philosophy

We have completed the architectural design phase of CosmicCouncil.

We are not seeking additional theoretical frameworks, new intelligence categories or speculative features.

We are now completing the machinery that will power the entire platform.

Our immediate priority is:

**Complete the analytical architecture. Ensure its internal correctness. Integrate it throughout the product. Make its underlying data sources replaceable and upgradeable.**

We will subsequently improve astronomical precision, classical calculation accuracy, quantitative calibration, analytical quality, performance, commercial usability and visual presentation.

The quality of our current input data must not unnecessarily constrain the development of our intellectual architecture.

Equally, our willingness to improve input data later must never become an excuse for incorrect analytical processing.

**Be flexible about replaceable inputs. Be uncompromising about analytical integrity.**

Proceed with implementation.
<!-- DOC_SOURCE_END path="docs/specs/CosmicCouncil_Implementation_Approval_Directive_2026-12-05.md" bytes="29665" -->

<!-- DOC_SOURCE_START path="docs/specs/CosmicCouncil_K05_Interaction_Intelligence_v1.0_a2e3163d.md" anchor="VOL02-K05-SPEC" sha256="a2e3163de72e586561b97cec98b95afe4a0b8ba2782445fbb99358fc5cd9b4cb" bytes="35363" lines="415" line_endings="LF" trailing_newline="true" utf8_bom="false" status="AUTHORITATIVE_DESIGN_SPEC" -->
Detailed conceptual and mathematical specification • Version 1.0 • 28 November 2026

Companion volume to CosmicCouncil Analytical Intelligence Kernel K01–K04, master specification V1.2. This document preserves the K05 design discussion as a standalone reference; it does not amend the earlier volume.

# Purpose and status

Establish how astrological influences interact before quantifying their combined consequences. The kernel must distinguish existence, magnitude, interaction, residual state and emergence. Exact mathematical operations, traditional astrological definitions and proprietary analytical models have different evidential status. This is a design specification, not an implemented or empirically validated predictive model.

K01 supplies evidence; K02 supplies entity state; K03 supplies contextual evidence authority; K04 supplies relational architecture. K05 supplies target-specific interactions. K06 will assess emergent chart-wide structure.

# Reading map

1–2 Philosophy and competing influences • 3 Fourteen mechanisms • 4–6 Targets, states and ledger • 7–9 Degree functions and planetary specificity • 10–14 Ordering, modifiers, configuration integrity and cycles • 15 Worked Jupiter example • 16–19 Registry, records, mathematical maturity and sensitivity • 20–22 PHI, dashboard and astrologers • 23–27 Laws, tests, decisions and roadmap.

All hypothetical values and response curves are illustrative. No coefficients or universal hierarchy are approved by this document.

# 1. Fundamental philosophy

A planet may simultaneously be debilitated in D1, exalted in D9, quantitatively strong, combust, retrograde, supported by its dispositor, participating in a Raja Yoga and subject to candidate Neecha Bhanga conditions. These are not interchangeable positive and negative points. Some concern capacity, some integrity, some modify specific constraints, and others establish new configurations or affect structures for which the planet is responsible.

| Question       | Meaning                                      |
|----------------|----------------------------------------------|
| Existence      | Does the condition qualify?                  |
| Magnitude      | How substantial is the original influence?   |
| Interaction    | How does another condition affect it?        |
| Residual state | What remains after applicable modifications? |
| Emergence      | Does a new property or configuration arise?  |

Every interaction must act on a defined analytical property through a defined mechanism. Neecha Bhanga targets a specific debilitation-related constraint under a qualifying definition. Vargottama establishes continuity of sign placement between D1 and D9, not an automatic positive bonus.

# 2. Why additive scoring is insufficient

| Planet | Support | Constraint | Net |
|--------|---------|------------|-----|
| A      | 85      | 65         | +20 |
| B      | 30      | 10         | +20 |
| C      | 55      | 35         | +20 |

The three illustrative states have identical net balance but different combined intensity. Preserve supporting and constraining profiles, original conditions, modifications and residuals. A composite is a summary, never a substitute for the underlying intelligence.

# 3. Fourteen interaction mechanisms

| ID  | Mechanism                | Function                                              |
|-----|--------------------------|-------------------------------------------------------|
| I01 | Qualification            | Establish existence before strength.                  |
| I02 | Independent contribution | Introduce distinct compatible information.            |
| I03 | Reinforcement            | Strengthen an existing influence.                     |
| I04 | Attenuation              | Reduce intensity without necessarily eliminating it.  |
| I05 | Cancellation             | Neutralise a specifically defined condition.          |
| I06 | Compensation             | Offset consequences through a separate mechanism.     |
| I07 | Transformation           | Change analytical classification or nature.           |
| I08 | Limitation               | Establish a cap or bottleneck.                        |
| I09 | Conditional activation   | Enable applicability under qualifying circumstances.  |
| I10 | Dependency transmission  | Convey eligible influences through relationships.     |
| I11 | Synergy                  | Establish a justified joint contribution.             |
| I12 | Saturation               | Bound cumulative contributions.                       |
| I13 | Competition              | Preserve opposing influences.                         |
| I14 | Emergence                | Establish a new configuration or structural property. |

## I01 — Qualification

Q = A AND B AND C; alternatively Q = A AND (B OR C). Mandatory conditions and alternative pathways must be explicit. If A is true, B false and C true, the second expression qualifies. If A is false it does not. Missing required data may produce indeterminate rather than false. A qualifying Yoga may have low integrity; high participant strength cannot make a nonqualifying Yoga exist.

## I02 — Independent contribution

S = A + B only when contributions are independent, compatible in meaning and units, and target the same defined property. Uchcha Bala is part of Sthana Bala, itself part of Shadbala; these are not three independent strength contributions. Retain all for diagnostics. Distinct capacity and operating observations may coexist without multiplication.

## I03 — Reinforcement

Candidate: A′ = A × R, R ≥ 1. Reinforcement may instead be categorical, conditional or bounded. Divisional or relational support requires an applicable rule and exact target. Reinforcing a function does not imply universal improvement in planetary health.

## I04 — Attenuation

Candidate: A′ = A(1 − m), 0 ≤ m ≤ 1. May reduce a supporting or constraining influence. Combustion requires planet-specific rules, solar separation, motion, exceptions, target and justified magnitude. Do not impose a universal 15-point penalty.

## I05 — Cancellation

Retain the original placement and dignity. Evaluate exact Neecha Bhanga definition, qualification, cancellation scope, residual constraint and any separately qualifying Yoga. Cancellation does not imply equivalence to exaltation. Neecha Bhanga and Neecha Bhanga Raja Yoga are not interchangeable. Other operating, capacity and dependency constraints remain.

## I06 — Compensation

Independent support can offset consequences while the original constraint remains. High Shadbala does not automatically cancel combustion; D9 exaltation does not automatically cancel D1 debilitation; a Yoga does not automatically erase a Dosha. Cancellation modifies the target; compensation preserves both channels.

## I07 — Transformation

Exchange illustrates transformation: sign placements → mutual dispositorship → qualifying Parivartana Yoga → house connections → applicable modifications → combined responsibilities. A new classification or relationship cannot be represented adequately by adding ten points to both planets.

## I08 — Limitation

Hypothetical participant values 88, 76, 24 yield arithmetic mean 62.7 and minimum 24. Neither is universally correct. Distinguish hard gate, hard cap, soft bottleneck and role-specific limitation. Candidate A′ = min(A,C) only when C is a justified cap. Mandatory, dominant and optional participants and alternative pathways require different treatment.

## I09 — Conditional activation

Separate permanent existence, conditional applicability, temporal activation and practical expression. A natal configuration may become relevant during a period without changing natal strength. K09 specifies detailed Dasha and transit rules. Activation does not guarantee manifestation.

## I10 — Dependency transmission

T(j→i,d) = f(Sj,Rij,C,d): source state, relationship eligibility, qualifying conditions and target dimension determine the applicable contribution. Do not transfer a fixed percentage of the entire dispositor PHI. Capacity, integrity and functional responsibility may have different relevance. Numerical transmission magnitude is not yet approved.

## I11 — Synergy

Candidate F(A,B) = F(A) + F(B) + J(A,B), where J is a separately justified joint contribution. A qualifying association between Kendra and Trikona lords can establish additional configuration information. Do not duplicate participant evidence or assume a numerical synergy bonus.

## I12 — Saturation

Distinguish linear accumulation, diminishing marginal contributions and hard limits. Candidate F(x) = L(1 − exp(−kx)); neither L nor k is approved. Deduplicate before saturation. Bound only where the measurement model justifies it.

## I13 — Competition

Retain I = (S,C). On a justified common scale, net = S − C, total intensity = S + C, shared intensity = min(S,C). Example S=75, C=60 gives 15, 135 and 60 respectively. Plot support horizontally and constraint vertically; distinguish low intensity, support-dominant, constraint-dominant and high competing intensity. Quadrant boundaries are illustrative, not approved thresholds. Preserve D1/D9 contrasts and simultaneous supportive and constraining configurations.

## I14 — Emergence

A qualifying Yoga, collective dispositor core, concentrated dependency network or shared bottleneck exists at combined-structure level. Create distinct evidence objects and relational entities when justified. This connects K05 to K06; individual PHI values cannot fully describe these structures.

# 4. Target-specific interaction model

| ID  | Target family                     |
|-----|-----------------------------------|
| T01 | Quantitative capacity             |
| T02 | Positional integrity              |
| T03 | Operating condition               |
| T04 | Dependency condition              |
| T05 | Divisional condition              |
| T06 | Functional orientation            |
| T07 | Structural authority              |
| T08 | Configuration integrity           |
| T09 | Domain-specific influence         |
| T10 | Deliverability                    |
| T11 | Temporal activation               |
| T12 | Structural resilience or exposure |

These are target families, not universal scores. One evidence object can yield multiple rule-justified impacts. Combustion targets operating condition; dispositor support targets dependency; D9 exaltation targets D9 positional condition; Neecha Bhanga targets a specific constraint; lordship targets responsibility; Mahadasha targets activation; shared Yoga participation targets exposure. Authority, current activation and Yoga count must not automatically inflate natal health.

# 5. Original, modified and residual states

Original state → interaction history → resulting and residual state. Preserve the original mathematical and classical evidence. Store all qualifying modifiers, targets, mechanisms, dependencies, outputs, remaining constraints and unresolved conditions. Derived states link to original evidence rather than overwriting it.

# 6. Planetary Modification Ledger (PML)

A navigable record of every qualifying interaction, reinforcement, constraint and modification. Extend the same architecture to houses, Ascendant, Yogas, Doshas and domains. Each entry exposes mechanism, affected dimension, source, target, rule, calculation, original and residual state, limitations and provenance.

| Jupiter example           | Ledger treatment                                      |
|---------------------------|-------------------------------------------------------|
| D1 debilitation           | Original positional condition retained                |
| D9 exaltation             | Separate divisional condition, not automatic reversal |
| Shadbala 329.93 V / 390 V | Distinct capacity measurement                         |
| Saturn dependency         | Conditional transmission; source assessment required  |
| Neecha Bhanga             | Evaluate individual rules; no assumed magnitude       |

# 7. Degree-based interaction intelligence

Preserve both classical classification and continuous astronomical measurements. Same-sign co-occupancy at 0.4° separation differs from co-occupancy at 23°. For normalized longitudes, shortest separation Δ = min(\|λ1 − λ2\|, 360° − \|λ1 − λ2\|). This is exact mathematics; astrological significance requires a rule.

| Category                    | Required measurement                               |
|-----------------------------|----------------------------------------------------|
| Combustion                  | Solar separation, planet, motion, thresholds       |
| Conjunction                 | Angular separation and definition                  |
| Planetary war               | Eligible planets, longitude, latitude, rule        |
| Exaltation/debilitation     | Sign dignity and distance from exact dignity point |
| Sign / Nakshatra boundaries | Distance to transition                             |
| Gandanta                    | Applicable junction and degree interval            |
| Divisional boundaries       | Distance to relevant Varga transition              |
| Aspect intensity            | Exactness and applicable strength methodology      |
| Stationary condition        | Actual longitudinal speed and criteria             |

No universal degree-strength curve. Use defined Uchcha Bala rather than inventing an equivalent dignity contribution and counting both.

# 8. Nonlinear and threshold functions

For illustrative separation d and threshold t \> 0: binary = 1 if d \< t, otherwise 0; linear = max(0,1 − d/t); quadratic = max(0,1 − d/t)². At d=5°, t=10°, outputs are 100%, 50%, 25%. These are alternative mathematical behaviours, not verified combustion or aspect formulas. Document classical basis, parameters, scope, boundary behaviour and limitations. Prefer categorical results when no defensible continuous function exists.

# 9. Planet-specific rules

| Entity      | Distinct considerations                                    |
|-------------|------------------------------------------------------------|
| Sun         | Solar strength, dignity, solar-specific rules              |
| Moon        | Phase, Paksha Bala, motion, lunar conditions               |
| Mars        | Motion, war eligibility, combustion                        |
| Mercury     | Solar proximity, retrogression, associations               |
| Jupiter     | Dignity, motion, combustion, responsibilities              |
| Venus       | Solar proximity, motion, operating conditions              |
| Saturn      | Motion, retrogression, dignity, dependencies               |
| Rahu / Ketu | Node convention, dispositors, method-specific associations |

Retrogression is not universally positive or negative; its Cheshta Bala contribution, astronomical meaning and traditional interpretation are distinct. Nodes require a separate Nodal Interaction Profile, not fabricated Shadbala.

# 10. Interaction order intelligence

Illustrative starting magnitude 40, addition 20, attenuation 50%: (40+20)×0.5=30, whereas 40×0.5+20=40. Order depends on whether attenuation targets the original or combined influence. Declare target reference, required inputs, precedence, combination policy, output and conflict policy. Use a directed acyclic derivation graph distinct from the potentially cyclic Natal Intelligence Graph. No universal cancellation-before-reinforcement rule.

# 11. Multiple modifiers

Original constraint 80, mitigation A=30%, B=40%: bounded additive residual 24; sequential proportional residual 33.6; strongest-only residual 48. Alternative qualifying pathways may instead establish one categorical cancellation. None of these numerical policies is universally approved.

| Policy                    | Use                                    |
|---------------------------|----------------------------------------|
| Exclusive                 | Mutually exclusive rules               |
| Alternative qualification | Several pathways establish same result |
| Independent accumulation  | Distinct compatible contributions      |
| Sequential transformation | One modifier targets another’s output  |
| Unresolved competition    | No justified reconciliation            |

Equivalent cancellation pathways must not produce repeated bonuses.

# 12. Configuration purity and integrity

| Property       | Meaning                                                            |
|----------------|--------------------------------------------------------------------|
| Qualification  | Whether configuration exists                                       |
| Purity         | Specified conditions free of defined interference                  |
| Potency        | Magnitude of relevant influences                                   |
| Integrity      | Condition and coherence of required participants and relationships |
| Deliverability | Capacity to express applicable potential                           |

| Illustrative Yoga | Purity | Potency | Integrity | Deliverability |
|-------------------|--------|---------|-----------|----------------|
| A                 | 90     | 40      | 60        | 45             |
| B                 | 50     | 90      | 80        | 75             |

A pure Yoga need not be powerful; a powerful Yoga can have competing influences. Define purity through configuration-specific conditions, not vague cleanliness. These distinctions underpin YSI and DSI.

# 13. Configuration interaction intelligence

| Target                   | Example                         |
|--------------------------|---------------------------------|
| Mandatory participant    | Operating constraint            |
| Qualifying relationship  | Aspect or conjunction condition |
| External dependency      | Dispositor condition            |
| Configuration            | Specific cancellation           |
| Functional expression    | House responsibility            |
| Divisional reinforcement | Relevant Varga evidence         |
| Temporal relevance       | Applicable period               |

Identify the pathway and participant role. Low PHI does not imply identical penalties across all Yogas. A constrained mandatory participant may reduce integrity without invalidating existence; an optional supporting participant may have a different effect. Separate existence, integrity and deliverability.

# 14. Dependency transmission and circularity

Chris 4 sign-dispositor cycle: Jupiter → Saturn → Mars → Venus → Jupiter. Computing each final score from the next final score creates circular dependencies. Stage A: establish fixed intrinsic states. Stage B: evaluate direct interactions from those states. Stage C: assess the collective core as a separate entity. Stage D: retain individual states, relational contributions and structural exposure separately.

Future candidate network model: x = b + Wx, where b is intrinsic state and W contains justified transmission coefficients. Spectral radius ρ(W) \< 1 ensures convergence of the standard fixed-point iteration and a unique solution. Mathematical convergence does not establish astrological validity. Recursive numerical propagation is deferred from V1; direct relational and collective core assessments remain possible.

# 15. Worked example — Jupiter in Chris 4

| Earlier acquired evidence                               | Treatment                                       |
|---------------------------------------------------------|-------------------------------------------------|
| D1 Capricorn                                            | Retain debilitation                             |
| D9 Cancer                                               | Retain exaltation within D9                     |
| 329.93 Virupas ≈ 5.50 Rupas; requirement 390 V = 6.50 R | Ratio ≈ 0.846; preserve capacity deficiency     |
| D1 Saturn dispositor                                    | Assess direct dependency                        |
| D9 Moon dispositor                                      | Separate divisional dependency                  |
| Candidate Neecha Bhanga                                 | Evaluate each rule independently                |
| 2nd and 5th lordships                                   | Functional responsibility, separate from health |
| Four-planet cycle                                       | Collective core and exposure                    |
| Jupiter Mahadasha                                       | Separate temporal overlay                       |

Reject arbitrary adjustments: D1 −20, D9 +15, Shadbala −10, assumed strong dispositor +10, assumed cancellation +20 = +15. This mixes dimensions, assumes unverified conditions and confuses compensation with cancellation. No final PHI is assigned. Earlier AstroWay data is illustrative, not freshly or independently verified.

# 16. Interaction Rule Registry

Version every rule; expose its exact basis and numerical assumptions. Four classes: R1 mathematical/astronomical; R2 classical qualification; R3 proprietary analytical; R4 methodology-specific investigative. They have distinct evidential status.

| Field                             | Purpose                                                |
|-----------------------------------|--------------------------------------------------------|
| Rule ID / name                    | Stable identity                                        |
| Methodology / classical reference | Tradition and documented basis                         |
| Mechanism                         | I01–I14                                                |
| Required evidence / relationships | K01 and K04 inputs                                     |
| Qualification / exclusions        | Mandatory, alternative and disqualifying conditions    |
| Target dimension / scope          | Exact property and entity                              |
| Operation / parameters            | Transformation, coefficients, limits, thresholds       |
| Parameter provenance              | Basis for each number                                  |
| Combination / precedence          | Modifier reconciliation and dependencies               |
| Output type                       | Categorical, quantitative, relational, configurational |
| Reliability / sensitivity         | Verification, methodology, uncertain inputs            |
| Test references / version         | Reproducibility and change tracking                    |

# 17. Interaction Execution Record

| Field                         | Meaning                                            |
|-------------------------------|----------------------------------------------------|
| Interaction ID / rule version | Unique execution and applied definition            |
| Source / target evidence      | Trigger and original affected influence            |
| Source / target entity        | Contributing and receiving entities                |
| Mechanism                     | Interaction type                                   |
| Qualification result          | Established, conditional, invalid or indeterminate |
| Original state                | Before interaction                                 |
| Applied operation             | Actual function and parameters                     |
| Resulting state / residual    | After interaction and remaining influence          |
| New evidence                  | Emergent finding                                   |
| Overlap references            | Duplicate or related contributions                 |
| Explanation                   | Traceable rationale                                |
| Limitations                   | Unresolved conditions and sensitivity              |
| Chart version                 | Underlying birth chart                             |

Registry defines what may happen; execution records establish what happened. Records support PML, Yoga Integrity Explorer, PHI breakdown and REFINE.

# 18. Mathematical maturity and verification

| Level | Status                             |
|-------|------------------------------------|
| L1    | Exact deterministic measurement    |
| L2    | Defined classical function         |
| L3    | Logical or categorical interaction |
| L4    | Proprietary quantitative model     |
| L5    | Empirically evaluated model        |

These are maturity categories, not a universal authority ranking. L4 may be internally consistent without predictive validity. Evaluate dimensional consistency, boundaries, monotonicity where intended, sensitivity, continuity, saturation, independence, reproducibility, interpretability and comparative robustness. Prospective outcome evaluation is separate from computational and classical verification.

# 19. Analytical model sensitivity

Hypothetical participant values 85, 75, 25: arithmetic mean 61.67; geometric mean ≈ 54.22; minimum 25. Spread ≈ 36.67 points. Different reasonable aggregation assumptions can materially alter a result. None is an approved YSI formula. Preserve model sensitivity alongside birth-time sensitivity, provider differences and methodological disagreement.

# 20. PHI derivation architecture

Intrinsic capacity + positional integrity + operating condition + dependency condition + divisional condition → K05 target-specific interactions → multidimensional Planetary Health Profile → justified composite PHI. Preserve original, modified and residual states and competing influences. Do not average all K02 properties or include structural authority, domain relevance or current activation as automatic health bonuses. Composite is the final summary, not the engine.

# 21. Chart Intelligence Interaction Explorer

Interactive dashboard concept: select a planet, inspect its capacity, dignity, divisional condition, dispositor, combustion and cancellation nodes; tabs for Support, Constraints, Modifiers and Unresolved. Each element opens evidence, rules, calculations and limitations. Stable entity references link to other chart structures. Illustrations must not masquerade as calculated assessments.

| Product                            | Purpose                                   |
|------------------------------------|-------------------------------------------|
| Planetary Modification Ledger      | Complete modification history             |
| Influence Interaction Matrix       | Supporting and constraining relationships |
| Cancellation & Mitigation Explorer | Rules, targets and residuals              |
| Planetary Constraint Profile       | Operating and positional constraints      |
| Degree Proximity Explorer          | Angular relationships and thresholds      |
| Competing Influence Map            | Simultaneous opposing conditions          |
| Configuration Integrity Matrix     | Participant roles and interactions        |
| Yoga Purity Profile                | Specific interference conditions          |
| Dependency Transmission Map        | Eligible relational pathways              |
| Residual Constraint Matrix         | Remaining constraints                     |
| Analytical Model Sensitivity       | Dependence on assumptions                 |
| Emergent Configuration Explorer    | Combined structural properties            |

# 22. Individual astrologers and REFINE

Instead of a pre-written interpretation or a single Jupiter score, supply original evidence, interactions, derived findings and unresolved conditions. Traditionalists can investigate cancellation rules, quantitative analysts Shadbala, structural analysts the collective core and divisional specialists relevant Vargas. Preserve independent methodological reasoning. REFINE must check compensation versus cancellation, omitted modifiers, double counting, unjustified transmission, critical participants, natal versus temporal confusion and dependence on unverified models.

# 23. Sixteen governing laws

| Law                            | Requirement                                                                                |
|--------------------------------|--------------------------------------------------------------------------------------------|
| 01 Qualification               | Existence before strength.                                                                 |
| 02 Target specificity          | Identify the exact affected property.                                                      |
| 03 Original state preservation | Never erase underlying evidence.                                                           |
| 04 Dimensional integrity       | Do not indiscriminately combine capacity, health, authority, favourability and activation. |
| 05 Independence                | No repeated numerical contribution from overlapping evidence.                              |
| 06 Conditionality              | Apply only when required conditions are established.                                       |
| 07 Residual influence          | Retain remaining constraints.                                                              |
| 08 Compensation                | Independent support is not cancellation.                                                   |
| 09 Specific cancellation       | Modify only the qualifying condition and scope.                                            |
| 10 Bounded influence           | Use justified cumulative and transmission limits.                                          |
| 11 Planetary specificity       | Use applicable entity-specific rules.                                                      |
| 12 Precedence                  | Follow explicit derivation dependencies.                                                   |
| 13 Non-circular derivation     | Prevent uncontrolled recursion.                                                            |
| 14 Emergence                   | Represent new configurations as distinct entities.                                         |
| 15 Mathematical justification  | Document basis and status of every function and parameter.                                 |
| 16 Epistemic integrity         | Do not equate sophistication with established predictive accuracy.                         |

# 24. Implementation and acceptance tests

Implement initially as modular TypeScript registry, typed execution records, pure functions and explicit derivation dependencies consuming K01–K04. No fourteen microservices or new infrastructure. Independently verify foundational calculations and classical definitions.

| Scenario                        | Expected result                                  |
|---------------------------------|--------------------------------------------------|
| Mandatory condition fails       | No strength-based qualification                  |
| Missing evidence                | Indeterminate                                    |
| Equivalent cancellation rules   | No duplicate contribution                        |
| D1 debilitation / D9 exaltation | Separate states                                  |
| High Shadbala / combustion      | Separate dimensions                              |
| Retrogression in Cheshta Bala   | No duplicate quantitative contribution           |
| Strong dispositor               | No universal PHI bonus                           |
| Shared modifier target          | Declared combination policy                      |
| Different execution orders      | Explicit dependencies                            |
| Weak mandatory participant      | Justified role-specific limitation               |
| Weak optional participant       | No automatic invalidation                        |
| Cyclic dispositorship           | No uncontrolled recursion                        |
| Rahu / Ketu                     | No fabricated Shadbala                           |
| Active Mahadasha                | Natal PHI unchanged                              |
| Corrected chart                 | Invalidate and recalculate affected interactions |
| Different model parameters      | Expose sensitivity                               |
| Identical execution             | Reproducible output                              |

# 25. Proposed V1 design decisions and open work

Retain fourteen mechanisms, twelve target families, immutable original evidence, complete modification ledger, distinct cancellation and compensation, independent competing axes, degree-sensitive and planet-specific rules, explicit combination policies, dependency-driven ordering, five configuration properties, target-specific transmission, five maturity categories, model sensitivity and versioned rule registry. Defer recursive numerical propagation.

Open: classical rule inventory and references, exact parameter sources, dimension-specific measurement functions, combination policies per rule, independent chart verification, acceptance fixtures and eventual prospective evaluation. Do not delegate invention of missing coefficients to the coding agent. No predictive probabilities from proprietary scores.

# 26. Kernel roadmap

| Kernel             | Question                               |
|--------------------|----------------------------------------|
| K01 Evidence       | What exists?                           |
| K02 State          | What is its condition?                 |
| K03 Authority      | What matters?                          |
| K04 Relational     | How is everything connected?           |
| K05 Interaction    | How do influences affect one another?  |
| K06 Structural     | What emerges from the complete system? |
| K07 Conflict       | How do competing findings coexist?     |
| K08 Deliverability | What potential can be expressed?       |
| K09 Temporal       | When does it become relevant?          |
| K10 Adjudication   | What conclusions are justified?        |

# 27. Bridge to K06 — Natal Structural Signature

Explore dominant planetary structures; Ascendant, Lagnesh and Kendra foundation; authority concentration; critical planets and systemic bottlenecks; dominant Yoga/Dosha families; shared dependencies; resilience and vulnerability; independent and overlapping support; cross-divisional coherence; domain dominance; chart-wide sensitivity and robustness. Illustrative radar dimensions: foundation, capacity, integrity, resilience, coherence and autonomy. These dimensions and any numerical scales remain to be designed. Dashboard links to planetary cores, critical dependencies, configuration integrity and alternative pathways.

K04 establishes relationships. K05 establishes interactions. K06 establishes intelligence emerging from the complete structure.

# Editorial and verification note

Source: the preceding K05 design discussion in this conversation. All 27 sections and their substantive mechanisms, examples, proposed formulas, laws and acceptance tests are retained in structured prose and tables. Interactive controls are represented by their logic and example values rather than executable widgets. No new classical sources or independent calculations were consulted. The angular separation formula explicitly assumes normalized longitudes. The model-sensitivity example uses rounded arithmetic; geometric mean is approximately 54.22.

<!-- DOC_SOURCE_END path="docs/specs/CosmicCouncil_K05_Interaction_Intelligence_v1.0_a2e3163d.md" bytes="35363" -->

<!-- DOC_SOURCE_START path="docs/specs/CosmicCouncil_K06_Structural_Intelligence_v1.0_a790887e.md" anchor="VOL02-K06-SPEC" sha256="a790887e8b449c00f9e6655e9b60ff53fc718505590783b4dc8ee990152b5f69" bytes="33487" lines="425" line_endings="LF" trailing_newline="true" utf8_bom="false" status="AUTHORITATIVE_DESIGN_SPEC" -->
# The Natal Structural Signature

Dedicated kernel specification • Version 1.0 • 28 November 2026

Purpose: preserve the complete conceptual K06 design as a standalone companion to K01–K04 v1.2 and K05 v1.0. This is not an implementation completion report or an approved scoring formula. All numerical demonstrations are illustrative unless explicitly identified as previously acquired chart data.

K01 identifies what exists. K02 understands its condition. K03 determines what matters. K04 establishes how everything is connected. K05 understands how elements modify one another. K06 examines what emerges when the chart is considered as a complete system.

# Foundations

## 1. Fundamental objective

The Natal Structural Signature (NSS) is a multidimensional, evidence-backed representation of the underlying architecture of a birth chart: a structural fingerprint, not a personality description, prediction or overall chart score. Identify what governs the chart, where authority is concentrated, indispensable planets, dominant configurations, vulnerabilities, alternative support pathways, interconnections among houses and domains, independent versus dependent strengths, and robustness under different analytical conditions. Charts with identical planetary health, similar Yogas and comparable Shadbala can have different architectures.

## 2. Individual strength versus structural importance

The strongest planet is not necessarily the most influential, indispensable or consequential. Preserve separate rankings for health, authority and criticality. A healthy peripheral planet does not automatically compensate for a constrained central dependency.

| Illustrative planet | Health | Authority | Criticality |
|---------------------|--------|-----------|-------------|
| Jupiter             | 92     | 35        | 20          |
| Saturn              | 54     | 91        | 95          |
| Mercury             | 76     | 70        | 60          |

# Part I — Structural dimensions

Sixteen logical capabilities, S01–S16, not necessarily separate services or numerical scores. The first eight address dominance, concentration, dependencies, bottlenecks, resilience, alternatives, foundation and houses.

## 3. S01 — Structural Dominance Intelligence

Construct a Planetary Dominance Profile with distinct dimensions, not a premature composite. Explain the underlying evidence for every ranking.

| Dominance type  | Measurement                                    |
|-----------------|------------------------------------------------|
| Quantitative    | Relative planetary capacity                    |
| Foundational    | Ascendant and Lagnesh involvement              |
| Positional      | Occupation of structurally important positions |
| Functional      | Important house lordships                      |
| Dispositional   | Dependence of other planets                    |
| Configurational | Consequential Yoga and Dosha participation     |
| Divisional      | Relevant reinforcement across Vargas           |
| Network         | Reach through natal graph                      |
| Domain-specific | Authority for a specific life domain           |
| Temporal        | Period authority, deferred to K09              |

Illustrative Saturn profile (unapproved 0–100 scale): capacity 54, foundation 85, position 78, lordship 88, dispositor 95, configuration 65, divisional 72, network 96. A radar chart may expose the contrasts; axis normalisation remains undefined.

## 4. S02 — Authority Concentration Intelligence

A concentrated architecture may have one principal dependency hub; a distributed architecture may have several interconnected hubs. Neither is intrinsically superior. A well-supported central planet can provide coherence; distributed authority may offer alternatives but also fragmentation. Measure concentration separately for dispositional authority, house governance and configuration dependencies.

Candidate established mathematical measure: Herfindahl concentration C = Σ pᵢ², where pᵢ is the share of a specifically defined authority family and shares sum to one. Effective hubs = 1/C. The astrological definition of shares is not approved.

| Scenario     | Sun/Moon/Mars/Mercury/Jupiter/Venus/Saturn (%) | C     | 1/C  |
|--------------|------------------------------------------------|-------|------|
| Concentrated | 5 / 8 / 7 / 8 / 12 / 5 / 55                    | 0.340 | 2.94 |
| Two hubs     | 5 / 8 / 7 / 30 / 30 / 5 / 15                   | 0.219 | 4.57 |
| Distributed  | 12 / 15 / 14 / 16 / 15 / 13 / 15               | 0.144 | 6.94 |

## 5. S03 — Critical Dependency Intelligence

Dominance describes influence; criticality describes consequences of dependence. Identify direct, indirect, collective, unique and replaceable dependencies. A planet governing few elements may be indispensable to one important configuration. Trace affected elements to original dependencies and distinguish mandatory, modifying and supportive links.

Illustrative downstream graph: Saturn → Jupiter → houses 2 and 5; Saturn → Mercury → house 10 and Yoga A; houses 5 and 10 feed a domain structure. These are hypothetical model dependencies, not real-world causal claims.

Counterfactual structural test: Δⱼ = F(G) − F(G \| j constrained), where F is a defined structural property of graph G. Alter assessed support availability and recompute affected structures without changing the birth chart. This measures model sensitivity and may identify single points of structural vulnerability.

## 6. S04 — Structural Bottleneck Intelligence

Several promising structures may depend on a comparatively constrained pathway. Example: two strong Dhana Yoga participants converge on a compromised dispositor. Assess shared dependency before claiming high deliverability. Never assume every dispositor relationship imposes a weakest-link limit; qualify the interaction under K05.

Bottleneck types: dispositional, configurational, functional, foundational, divisional and temporal. Record upstream strengths, limiting factor, downstream exposure, applicable modifications and alternative pathways.

## 7. S05 — Structural Resilience Intelligence

Resilience is retention of functional support under specified constraints within the model, not absence of weaknesses. A chart with constrained planets can have well-supported architecture; many powerful planets can coexist with fragile shared dependencies.

| Mechanism     | Meaning                                          |
|---------------|--------------------------------------------------|
| Mitigation    | Reduces a specific constraint                    |
| Compensation  | Provides support through another mechanism       |
| Redundancy    | Provides another viable pathway                  |
| Reinforcement | Strengthens an existing pathway                  |
| Resilience    | Retention of support under specified constraints |

Chart Resilience Profile: foundational, planetary dependency, house, configuration, domain and cross-divisional resilience separately.

## 8. S06 — Redundancy and Alternative Pathways

Three named Yogas may depend on one planet or on three distinct mechanisms. Shared lineage, participants and dependencies must be distinguished from genuinely alternative routes. More supporting evidence is not automatically more independent support.

| Stress-test scenario       | Baseline          | Primary dependency constrained             |
|----------------------------|-------------------|--------------------------------------------|
| Y1, Y2, Y3 all depend on A | 3 supported paths | All three exposed                          |
| Y1→A, Y2→B, Y3→C           | 3 supported paths | Two paths retained under model assumptions |

## 9. S07 — Foundational Integrity Intelligence

Extend Ascendant Health and Lagnesh Health into a Foundational Structural Profile. Preserve Ascendant, Moon and Sun reference frameworks separately; AHI is a derived output, not a replacement for this profile.

| Component                  | Assessment                                          |
|----------------------------|-----------------------------------------------------|
| Ascendant                  | Condition, degree, influences, sensitivity          |
| Lagnesh                    | Capacity, integrity, dependencies, authority        |
| Ascendant–Lagnesh          | Mutual support and alignment                        |
| Kendra network             | Condition and relationships of houses and lords     |
| Trikona network            | Condition and relationships of houses and lords     |
| Moon                       | Condition and relevant Chandra Lagna architecture   |
| Sun                        | Condition and relevant solar-reference architecture |
| D9 foundation              | Navamsa Ascendant, lord and relevant reinforcement  |
| Foundational dependencies  | Shared supports and vulnerabilities                 |
| Foundational modifications | Cancellation, mitigation and reinforcement          |

## 10. S08 — House Architecture Intelligence

A house is not an isolated container. Its structural footprint includes lord, occupants, aspects, Karakas, dispositional relationships, Bhavabala, Ashtakavarga, relevant Vargas and configurations. These measure different things. High Bhavabala and a constrained lord must coexist as separate findings.

House Structural Record (HSR): capacity, integrity, functional authority, reinforcement, constraints, dependency exposure, inter-house connections, resilience, divisional correspondence and analytical reliability. Every connection should open its evidence and dependency records.

House Interconnection Matrix: 12 × 12 cells; shared lordship, exchange, aspect, occupation and configuration participation establish different links. Each cell exposes actual relationships, direction, evidence, methodology and modifications. A symmetrical heatmap is only an illustrative display; the underlying graph preserves directionality.

# Part II — Configuration and system-level intelligence

## 11. S09 — Configuration Architecture Intelligence

Assess collective architecture rather than listing detected Yogas and Doshas in isolation.

| Level                 | Question                                   |
|-----------------------|--------------------------------------------|
| Qualification         | Are defining rules satisfied?              |
| Individual integrity  | What is the condition of participants?     |
| Internal structure    | How do participants interact?              |
| External dependency   | What other planets or houses are required? |
| Systemic significance | How important is it to the wider chart?    |

Yoga clusters: preserve individual classical classifications while identifying shared structural cores, such as overlapping Kendra–Trikona lord relationships. Named Yoga count is distinct from the number of underlying mechanisms. Yoga A, B and C may all map to one shared planetary relationship and configuration cluster. Products: Dominant Yoga Clusters, Configuration Dependency Matrix, Yoga Integrity Explorer, Dosha Constraint Network, Configuration Independence Analysis. YSI and DSI consume these findings without replacing them.

## 12. S10 — Structural Reinforcement Intelligence

Strong dignity, relevant support, important lordship, qualified Yoga and relevant divisional reinforcement may collectively support a pathway. Verify that they reinforce the same proposition; D10 support for a professional proposition does not automatically reinforce marriage.

| Category         | Mechanism                                            |
|------------------|------------------------------------------------------|
| Local            | Support within an individual element                 |
| Relational       | Support from connected elements                      |
| Configurational  | Support through a qualified configuration            |
| Cross-divisional | Relevant support in another chart frame              |
| Systemic         | Distinct pathways reinforce a structural proposition |

Every finding carries target, scope, evidence lineage and methodology.

## 13. S11 — Structural Constraint Intelligence

Classify constraints by scope: local (planet or house), relational (specific relationship), dependency (downstream reliance), configurational (Yoga or Dosha), domain (life domain), systemic (multiple structures). Propagation is never automatic: K04 identifies connection, K05 qualifies modification, K06 determines exposure. This prevents invented cascading negative effects.

## 14. S12 — Structural Balance and Polarisation

Averages conceal distributions. Examine concentration, dispersion, extremes, asymmetry, supporting and constraining clusters, and polarisation across dimensions. Candidate tools: standard deviation, percentile spread, entropy, concentration and multidimensional clustering. Balance is not inherently favourable.

| Illustrative chart | H1–H12 values                                  | Mean  | Population SD |
|--------------------|------------------------------------------------|-------|---------------|
| A                  | 65, 70, 60, 65, 70, 60, 65, 70, 60, 65, 70, 60 | 65.00 | 4.08          |
| B                  | 95, 90, 35, 30, 95, 90, 35, 30, 95, 90, 65, 30 | 65.00 | 28.94         |

Documentation correction: the original demonstration described both means as 65, but the supplied B values average 65.00 as well only if their sum is 780; their actual sum is 780. The table uses the calculated mean and standard deviation. The conceptual point remains that distributions can differ substantially despite similar averages.

## 15. S13 — Cross-Divisional Architecture Intelligence

Do not count Vargas as equal votes. Different Vargas have distinct purposes and methodological roles. Cross-Varga Structural Profile examines dignity, dispositors, functional roles, house occupation, configurations, dominance and dependency architecture. A peripheral D1 planet may be significant in a domain-specific Varga. Preserve chart frames and qualify reinforcement.

| Planet  | D1  | D9  | D10 | D7  | D12 |
|---------|-----|-----|-----|-----|-----|
| Sun     | ++  | \+  | ++  | —   | \+  |
| Moon    | ++  | ++  | —   | \+  | ++  |
| Mars    | —   | ++  | ++  | \+  | —   |
| Mercury | \+  | —   | ++  | \+  | \+  |
| Jupiter | −−  | ++  | \+  | ++  | —   |
| Venus   | \+  | −   | —   | ++  | \+  |
| Saturn  | —   | ++  | \+  | −   | —   |

Hypothetical dignity classifications only: + favourable, — neutral, − constrained; not complete health or outcome probability.

## 16. S14 — Life Domain Interdependence Intelligence

Career, wealth, relationships, family, education and creativity can share house lords, Yogas and critical dependencies. Life Domain Interconnection Map identifies shared natal structures and direct domain overlaps. The connection is a structural finding, not a proven causal relationship between life outcomes. Interpretation belongs to the individual astrologer.

# Part III — Robustness and emergent intelligence

## 17. S15 — Structural Sensitivity Intelligence

Recompute chart and graph under legitimate uncertainty: birth time, house boundaries, Nakshatra/Pada boundaries, divisional boundaries, mean versus true nodes, supported ayanamsas and alternative classical rules. Distinguish astronomical (positions), classification (placement or rule), structural (network) and analytical (derived finding) sensitivity. Do not estimate from generic Varga assumptions.

| Hypothetical retained classification | ±1 min | ±5 min | ±15 min | ±30 min |
|--------------------------------------|--------|--------|---------|---------|
| D1 planetary signs                   | 100    | 100    | 100     | 100     |
| Ascendant degree                     | 98     | 95     | 85      | 70      |
| D9 Ascendant                         | 100    | 100    | 60      | 35      |
| KP cusp sub-lords                    | 90     | 70     | 45      | 20      |
| D60 architecture                     | 65     | 35     | 15      | 5       |
| Major Yoga qualification             | 100    | 100    | 90      | 75      |

Illustrative percentages of sampled scenarios retaining a defined classification; not computed chart results or predictive confidence. A continuous degree needs an explicitly defined tolerance/classification before retention can be measured.

## 18. S16 — Emergent Structural Pattern Intelligence

Candidate patterns describe the whole architecture, not new classical Yogas, personality labels or predictions. Multiple patterns may coexist; avoid rigid chart archetypes.

| Pattern                 | Description                                     |
|-------------------------|-------------------------------------------------|
| Centralised             | Authority around principal hub                  |
| Distributed             | Authority across several hubs                   |
| Dual-core               | Two principal centres                           |
| Collective-core         | Interdependent planetary group                  |
| Reinforced              | Multiple qualified supporting pathways          |
| Dependency-fragile      | Reliance on constrained dependencies            |
| Compensated             | Alternative support despite local constraints   |
| Polarised               | Large contrasts across dimensions               |
| Divisional-contrast     | Material differences across relevant frames     |
| Foundationally anchored | Strongly connected foundational structures      |
| Configuration-dominant  | Few configurations govern substantial territory |
| Domain-clustered        | Domains share important underlying structures   |

# Part IV — Mathematical architecture

## 19. Graph intelligence

K04 establishes the Natal Intelligence Graph; K06 analyses its properties. Never run centrality indiscriminately across heterogeneous edges. Build methodologically qualified projections: dispositor, house governance, configuration dependency, foundational support and domain influence. Each defines eligible edges, direction, rules and limitations.

| Technique                     | Potential application                         |
|-------------------------------|-----------------------------------------------|
| In-degree / out-degree        | Direct dependency and influence counts        |
| Weighted degree               | Qualified relationship intensity              |
| Reachability                  | Downstream exposure                           |
| Strongly connected components | Mutual dependency groups                      |
| Betweenness centrality        | Potential intermediary bottlenecks            |
| Eigenvector centrality        | Influence within connected authority networks |
| Graph dominators              | Mandatory paths from a defined origin         |
| Independent path analysis     | Alternative support mechanisms                |
| Community detection           | Structural clusters                           |
| Graph perturbation            | Structural sensitivity                        |
| Concentration indices         | Authority distribution                        |
| Distribution statistics       | Balance and polarisation                      |

## 20. Structural centrality is not criticality

Six weak supporting house connections may imply more reach than two mandatory dependencies, but less criticality. Measure connectivity, reach, authority, exclusivity, dependency consequence and replacement availability separately. Composite criticality awaits defined mechanisms.

## 21. Collective planetary cores

Mutual exchanges and circular dispositor chains require collective dependency entities. Example A→B→C→A: identify a strongly connected group rather than recursively amplifying strength. Assess internal relationships, individual states, external dependencies, exchanges, modifications and collective integrity. Preserve individual identities; the core is additional.

## 22. Preserve competing influences

High influence and high vulnerability must not collapse to moderate significance. Supporting and constraining architecture remain independent axes. Four illustrative quadrants: constraint dominant (low support/high constraint), strong competing forces (high/high), limited influence (low/low), support dominant (high support/low constraint). A net score conceals the difference. Pass both axes to K07.

# Part V — Natal Structural Signature

## 23. NSS master analytical record

Versioned, evidence-backed and navigable. Reference underlying K01–K05 records, not replace them. Every finding is traceable to evidence, relationships, interaction rules, methodology and calculation version.

| Collection                 | Content                             |
|----------------------------|-------------------------------------|
| Dominance Profile          | Principal planets and structures    |
| Authority Distribution     | Concentration and governance        |
| Dependency Architecture    | Cores, chains and relationships     |
| Criticality Profile        | Indispensable structures            |
| Vulnerability Profile      | Bottlenecks and exposure            |
| Resilience Profile         | Alternative support pathways        |
| Foundational Profile       | Ascendant and foundational networks |
| House Architecture         | House states and interconnections   |
| Configuration Architecture | Yoga and Dosha clusters             |
| Divisional Architecture    | Cross-Varga relationships           |
| Domain Architecture        | Shared life-domain structures       |
| Robustness Profile         | Sensitivity and reliability         |

## 24. Worked example — Jupiter in Chris 4

Earlier AstroWay evaluation: Jupiter Capricorn D1, Cancer D9, Shadbala approximately 329.93 Virupas, H2 and H5 lord for Scorpio Ascendant. This is previously acquired data, not a fresh execution of the corrected foundational dataset.

| Layer | Finding                                      |
|-------|----------------------------------------------|
| K01   | Placements, Shadbala, lordships              |
| K02   | Mixed planetary state                        |
| K03   | Authority depends on question                |
| K04   | Saturn, Moon, houses and other relationships |
| K05   | Applicable modifications and interactions    |
| K06   | Significance within wider architecture       |

Investigate H2–H5 functional connection, Saturn critical dependency, shared Jupiter configuration participation, alternative house support, relevant D9 reinforcement, and authority relative to individual condition. Do not assume D9 exaltation cancels D1 debilitation or that Jupiter is dominant. Require qualified rules and complete graph.

# Part VI — Chart Intelligence products

## 25. Interactive Structural Intelligence Dashboard

Premium customer-facing exploration of their chart architecture. Every summary drills down to structured evidence, calculation method and version. No life interpretation is required to inspect the data. Demonstration tabs: Overview, Authority, Dependencies, Resilience, Houses, Vargas. Use warm ivory and muted gold as a concept, not a final UI requirement.

Illustrative overview: concentrated authority, Saturn principal hub, shared core, mixed divisional reinforcement. Dominance demo Saturn 92, Jupiter 76, Mercury 64, Mars 47. Authority shares demo Saturn 40%, Jupiter 23%, Mercury 15%, Mars 10%, others 12%. Dependency demo Saturn dispositional hub, Jupiter H2–H5 governance, Mercury alternative functional pathway. Resilience demo multiple foundational paths, concentrated configuration exposure, selected alternative support. Houses demo H2/H5/H10 hubs. Vargas demo D1 baseline, D9 contrast, D10 professional, D7 domain-specific. All are mock data, not scored customer charts.

| Product                         | Exploration                             |
|---------------------------------|-----------------------------------------|
| Natal Structural Signature      | Complete overview                       |
| Most Influential Planets        | Multidimensional dominance              |
| Most Critical Planets           | Dependency consequences                 |
| Planetary Authority Map         | Authority distribution                  |
| Planetary Dependency Explorer   | Direct and indirect relationships       |
| Collective Planetary Cores      | Exchanges and circular networks         |
| Structural Bottleneck Explorer  | Limiting dependencies                   |
| Structural Vulnerability Map    | Concentrated exposure                   |
| Chart Resilience Profile        | Alternative support                     |
| Foundational Integrity Profile  | Ascendant and foundational architecture |
| House Interconnection Matrix    | House relationships                     |
| Dominant Yoga Clusters          | Shared configuration mechanisms         |
| Dosha Constraint Network        | Qualified constraint pathways           |
| Structural Reinforcement Map    | Supporting relationships                |
| Structural Balance Profile      | Distribution and polarisation           |
| Cross-Varga Structural Matrix   | Divisional reinforcement and contrast   |
| Life Domain Interconnection Map | Shared domain architecture              |
| Birth Time Sensitivity Map      | Robustness under uncertainty            |

# Part VII — AI astrologers and engineering contract

## 26. How K06 changes investigation

Example question: Why do my professional and financial circumstances seem interconnected? Retrieve relevant domain graphs, shared authorities, planetary conditions, common dependencies, configuration clusters, independent support and subsequently temporal activation. Different astrologers use different methodological priorities. Shared analytical foundation, independent intellectual investigation. REFINE detects multiple investigations relying on the same structural mechanism even when terminology differs.

## 27. Structural Finding Record

Persistent, inspectable conceptual TypeScript contract; reconcile with actual Layer C and K01–K05 before implementation.

interface StructuralFinding {  
id: string;  
chartVersion: string;  
structuralDimension: string;  
findingType: string;  
analyticalScope: string;  
methodology: string;  
primaryEntities: string\[\];  
relatedEntities: string\[\];  
graphProjectionId: string;  
evidenceRefs: string\[\];  
relationshipRefs: string\[\];  
interactionRefs: string\[\];  
measurements: StructuralMeasurement\[\];  
supportingPathways: string\[\];  
constrainingPathways: string\[\];  
criticalDependencies: string\[\];  
alternativePathways: string\[\];  
sensitivityRefs: string\[\];  
verificationStatus: string;  
unresolvedConditions: string\[\];  
derivationRuleVersion: string;  
rationale: string;  
}

## 28. What K06 must not do

No universal birth chart quality score or automatic superior/inferior, lucky/unlucky or destined-for-success classification. Concentration is not automatically favourable; vulnerability is not inevitable failure. Graph measures are not empirically established predictive probabilities. K07 handles conflicts, K08 deliverability, K09 activation, K10 adjudication. Real-world interpretation remains separate and informed by circumstances and astrology’s limitations.

# Part VIII — Governing principles and validation

## 29. Sixteen laws of Structural Intelligence

| Law                         | Principle                                                          |
|-----------------------------|--------------------------------------------------------------------|
| 01 Emergence                | Whole contains properties not captured by individual measurements. |
| 02 Distinction              | Strength, dominance, authority and criticality are separate.       |
| 03 Context                  | Importance depends on analytical scope.                            |
| 04 Typed relationships      | Relationship families retain their meaning.                        |
| 05 Dependency               | Consequences follow qualified dependencies.                        |
| 06 Criticality              | Connection count does not establish indispensability.              |
| 07 Concentration neutrality | Concentration is not inherently favourable or unfavourable.        |
| 08 Resilience               | Weakness and resilience can coexist.                               |
| 09 Independence             | Named configurations need not be independent mechanisms.           |
| 10 Circularity              | Cycles must not artificially amplify.                              |
| 11 Competing influences     | Support and constraint remain independently visible.               |
| 12 Divisional integrity     | Frames retain distinct methodological purposes.                    |
| 13 Sensitivity              | Account for relevant input uncertainty.                            |
| 14 Temporal separation      | Natal architecture remains distinct from activation.               |
| 15 Traceability             | Findings reproducible from underlying records.                     |
| 16 Epistemic integrity      | Measurements are not proof of causation or prediction.             |

## 30. Engineering and validation requirements

| Scenario                                | Expected behaviour                                |
|-----------------------------------------|---------------------------------------------------|
| Strong peripheral planet                | High health without artificial criticality        |
| Weak central planet                     | High exposure without inflated health             |
| Shared Yoga dependency                  | Identify common mechanism                         |
| Independent Yoga pathways               | Preserve distinct support                         |
| Mutual exchange                         | Recognise collective core                         |
| Circular dispositor chain               | Prevent recursive amplification                   |
| Alternative support                     | Identify qualified redundancy                     |
| Mandatory dependency                    | Identify potential bottleneck                     |
| Invalid Yoga                            | Exclude from qualified configuration architecture |
| Unknown dependency condition            | Preserve uncertainty                              |
| Contradictory Vargas                    | Retain relevant findings                          |
| Equal averages, different distributions | Recognise different profiles                      |
| Birth-time boundary                     | Recompute affected relationships                  |
| Methodological variation                | Separate graph projections                        |
| Repeated evidence                       | Prevent structural inflation                      |
| Chart correction                        | Invalidate and regenerate dependent findings      |
| Identical inputs and versions           | Identical deterministic outputs                   |
| Changed current Dasha                   | Preserve natal signature                          |

Validation separates computational correctness, fidelity to specified astrological methodology, and empirical predictive validity. The first two can be tested in engineering; the third requires separate prospective research. Sixteen dimensions, graph projections and mathematical candidates are conceptual; numerical weights, thresholds and universal aggregation functions remain unapproved.

## 31. Position within the complete kernel

| Kernel                            | Question                                          |
|-----------------------------------|---------------------------------------------------|
| K01 Evidence                      | What exists?                                      |
| K02 State                         | What condition is it in?                          |
| K03 Contextual Evidence Authority | What matters and why?                             |
| K04 Relational                    | How is everything connected?                      |
| K05 Interaction                   | How do elements modify one another?               |
| K06 Structural                    | What architecture emerges?                        |
| K07 Conflict                      | Where do competing findings coexist?              |
| K08 Deliverability                | What potential can be expressed within the model? |
| K09 Temporal                      | When are relevant structures activated?           |
| K10 Adjudication                  | What does the evidence collectively support?      |

Central design principle: understand a birth chart as an interconnected, multidimensional astrological architecture with authority distribution, dependencies, reinforcement, vulnerabilities, resilience and structural signature, not merely placements, strengths, weaknesses, Yogas and Doshas.

Next: K07 Conflict Intelligence — determine why competing indications coexist, whether they genuinely contradict, which propositions they affect, whether reconciliation is justified, and when preserving contradiction is the most accurate finding.

<!-- DOC_SOURCE_END path="docs/specs/CosmicCouncil_K06_Structural_Intelligence_v1.0_a790887e.md" bytes="33487" -->

<!-- DOC_SOURCE_START path="docs/specs/CosmicCouncil_K07_Conflict_Intelligence_v1.0_8e4a84a1.md" anchor="VOL02-K07-SPEC" sha256="8e4a84a15079b6dae389c805ff6e07ec4ac590dbe287a10d7ef38bebc8a054cc" bytes="42313" lines="684" line_endings="LF" trailing_newline="true" utf8_bom="false" status="AUTHORITATIVE_DESIGN_SPEC" -->
# Competing evidence, contradictions and analytical reconciliation

Dedicated kernel specification • Version 1.0 • 28 November 2026

Companion to K01–K06. Conceptual design, not implemented or calibrated production rules. Numerical demonstrations are illustrative except the explicitly identified earlier Chris 4 provider data. Astrology is not empirically established as a predictive science.

## 1. Fundamental objective

Develop a Conflict Intelligence Repository (CIR) of structured, traceable competing findings. Distinguish apparent and genuine contradictions, competing and mutually exclusive findings, dimensional and methodological differences, conditional modifications and cancellations, natal potential and manifestation, natal architecture and temporal activation, computational and interpretative disagreements, resolvable conflict and irreducible uncertainty. Investigate origin, significance, reconciliation and residual implications.

Workflow: supporting and constraining evidence → detection → qualification (dimension, scope, method, time) → reconciliation investigation (modification, dependency, authority) → reconciled, qualified or unresolved.

## 2. Conflict is not necessarily a defect

Complexity must not be mistaken for inconsistency. Averaging a multidimensional planet into moderate strength destroys information. Preserve its distinct properties and investigate their functional interactions.

| Illustrative dimension   | Value (unapproved scale) |
|--------------------------|--------------------------|
| Quantitative capacity    | 92                       |
| Positional integrity     | 85                       |
| Operating condition      | 35                       |
| Dependency resilience    | 28                       |
| Divisional reinforcement | 88                       |
| Structural authority     | 94                       |

# Part I — Taxonomy of conflict

## 3. Fourteen conflict families

| ID   | Family                      |
|------|-----------------------------|
| CF01 | Dimensional                 |
| CF02 | Positional–Quantitative     |
| CF03 | Intrinsic–Relational        |
| CF04 | Authority–Condition         |
| CF05 | Cross-Divisional            |
| CF06 | Configuration–Participant   |
| CF07 | Configuration–Configuration |
| CF08 | Modification                |
| CF09 | Dependency                  |
| CF10 | Functional and Domain       |
| CF11 | Methodological              |
| CF12 | Natal–Temporal              |
| CF13 | Computational and Input     |
| CF14 | Historical and Contextual   |

Families may overlap; multiple classifications must not duplicate underlying evidence.

## 4. CF01 — Dimensional conflict

| Finding A            | Finding B            | Treatment                        |
|----------------------|----------------------|----------------------------------|
| High strength        | Poor condition       | Preserve dimensions              |
| High authority       | High vulnerability   | Investigate structural exposure  |
| Low autonomy         | Strong dispositor    | Investigate supported dependence |
| High stability       | Unfavourable dignity | Stability is not favourability   |
| Strong reinforcement | Strong constraints   | Preserve competing influences    |

Often a dimensional contrast rather than a logical contradiction. No reconciliation is necessary merely because properties differ.

## 5. CF02 — Positional–Quantitative conflict

A debilitated planet may have substantial Shadbala; an exalted planet may fall below its requirement. Investigate component strength, degree of dignity, operating conditions, divisional findings and modifications. Dignity contributes to certain Shadbala components, so these distinct measures are not wholly independent; apply K01 lineage. High capacity with constrained dignity and low capacity with favourable dignity are distinct profiles, not interchangeable averages.

## 6. CF03 — Intrinsic–Relational conflict

| Intrinsic state | Environment | Candidate condition   |
|-----------------|-------------|-----------------------|
| Strong          | Strong      | Reinforced strength   |
| Strong          | Constrained | Exposed strength      |
| Constrained     | Strong      | Supported weakness    |
| Constrained     | Constrained | Compounded constraint |

These classifications require K04 relationship and K05 transmission qualification. A strong planet does not automatically become weak because its dispositor is constrained, nor does a weak planet become strong because its dispositor is powerful.

## 7. CF04 — Authority–Condition conflict

| Authority | Constrained condition | Strong condition    |
|-----------|-----------------------|---------------------|
| High      | Critical exposure     | Structural anchor   |
| Limited   | Local constraint      | Peripheral strength |

Identical constraints can have different consequences depending on authority and dependencies. Criticality additionally requires qualified consequences. Feed Critical Planet Analysis and Structural Vulnerability Map.

## 8. CF05 — Cross-Divisional conflict

Example: Jupiter debilitated in D1 Capricorn and exalted in D9 Cancer. Investigate relevant reinforcement, classical modification eligibility, affected proposition, residual D1 constraints and respective dispositors. Do not assign generic positive and negative Varga points.

| Relationship             | Meaning                                              |
|--------------------------|------------------------------------------------------|
| Concordance              | Relevant findings support same proposition           |
| Reinforcement            | One frame strengthens a qualified finding            |
| Contrast                 | Different conditions coexist                         |
| Specialisation           | Finding significant in a particular domain           |
| Conditional modification | Defined rule permits cross-frame modification        |
| Genuine disagreement     | Comparable findings support incompatible conclusions |

Not every D1–D9 difference is a contradiction, favourable D9 a cancellation, or unfavourable D10 a negation of professional potential. Maintain a Cross-Divisional Conflict Ledger.

## 9. CF06 — Configuration–Participant conflict

| State          | Question                                          |
|----------------|---------------------------------------------------|
| Existence      | Does Yoga qualify?                                |
| Purity         | How closely does it satisfy defining conditions?  |
| Potency        | Strength of mechanism?                            |
| Integrity      | Condition of participants?                        |
| Deliverability | Can relevant functions be expressed within model? |
| Activation     | Are relevant temporal conditions present?         |

A constrained participant does not invalidate a Yoga unless a mandatory formation condition fails. Integrity, potency and deliverability may be constrained. Apply equally to Doshas; feed YSI and DSI.

## 10. CF07 — Configuration–Configuration conflict

Supporting Yoga and constraining Dosha may affect a shared planet, house or proposition. Examine shared mechanisms, proposition alignment, temporal scope and recognised modification rules. Neither automatically cancels the other; retain residual support and constraint independently.

## 11. CF08 — Modification conflict

| Outcome            | Meaning                                                                        |
|--------------------|--------------------------------------------------------------------------------|
| Cancellation       | Specific condition cancelled under applicable rule                             |
| Mitigation         | Intensity or consequences reduced                                              |
| Compensation       | Alternative support without removing original constraint                       |
| Transformation     | Qualified interaction produces different configuration or functional condition |
| Conditional relief | Modification applies only in defined scope or condition                        |

Neecha Bhanga example: retain original debilitation, qualifying rule, modified state and residual state. Cancellation does not establish exaltation, exceptional strength, favourable orientation or guaranteed outcome.

## 12. CF09 — Dependency conflict

Sign dispositor, Nakshatra lord and D9 dispositor may exhibit different conditions. Preserve methodological purpose and authority rather than choosing a universal winner. Identify conflicting dependencies, shared bottlenecks, competing support paths, collective-core conflicts and alternatives; expose structurally exposed strengths and supported constraints.

# Part II — Interpretation and investigation

## 13. CF10 — Functional and Domain conflict

Natural significations, functional lordships, configuration roles and methodological classifications may differ. Strong planets are not universally favourable. Preserve separate domain orientations for K08.

| Illustrative domain | Support | Constraint |
|---------------------|---------|------------|
| Career              | 85      | 25         |
| Wealth              | 78      | 48         |
| Relationships       | 40      | 72         |
| Education           | 65      | 30         |
| Family              | 52      | 55         |

Independent measures need not total 100; scales unapproved.

## 14. CF11 — Methodological conflict

| Method       | Candidate emphasis                                        |
|--------------|-----------------------------------------------------------|
| Parashari    | Lordships, conditions, Yogas, Dashas                      |
| KP           | Cuspal significations, stellar and sub-lord relationships |
| Jaimini      | Karakas, Rashi aspects, Arudhas, Dashas                   |
| Nakshatra    | Stellar relationships and rules                           |
| Divisional   | Frame-specific structure                                  |
| Ashtakavarga | Relevant bindu distributions and rules                    |

Convergence must occur at proposition level, not by counting favourable narrative conclusions. Preserve each method’s valid internal hierarchy. K03 contextual authority, K07 disagreement investigation and K10 adjudication remain distinct.

| Hypothetical career proposition | Parashari   | KP           | Jaimini      |
|---------------------------------|-------------|--------------|--------------|
| Natal potential                 | Supportive  | Not assessed | Supportive   |
| Advancement in defined period   | Conditional | Constraining | Unresolved   |
| Leadership                      | Supportive  | Not assessed | Supportive   |
| Immediate transition            | Unresolved  | Conditional  | Not assessed |

## 15. CF12 — Natal–Temporal conflict

| Natal potential | Activation | Candidate state                           |
|-----------------|------------|-------------------------------------------|
| Strong          | Relevant   | Aligned support                           |
| Strong          | Limited    | Latent potential                          |
| Constrained     | Relevant   | Activated constraints or mixed conditions |
| Constrained     | Limited    | Limited current relevance                 |

Not predictions. K07 identifies contrast, K08 deliverability, K09 activation. Never alter permanent natal health merely because a Mahadasha or Antardasha is active.

## 16. CF13 — Computational and Input conflict

| Class          | Example                                   |
|----------------|-------------------------------------------|
| Input          | Different birth times or coordinates      |
| Convention     | Mean versus true node                     |
| Algorithm      | Shadbala implementations                  |
| Classification | Boundary or dignity assignments           |
| Data integrity | Missing, inconsistent or malformed values |
| Version        | Different chart revisions                 |

Prior provider evaluations exposed timezone-sensitive calculations, house systems and other convention differences. Route discrepancies to foundational verification; never conceal astronomical errors with interpretation. Critical unresolved inputs make dependent findings conditional or indeterminate.

## 17. CF14 — Historical and Contextual conflict

Historical Consistency Ledger: original proposition, relevant chart evidence, actual reported event, temporal correspondence, discrepancies and revisions. Separate astrological finding, reported life event and consistency assessment. Do not dismiss lived facts or retrospectively fit every event. Historical correspondence is not proof of predictive validity; distinguish prospective predictions. Keep private context permission-controlled and separate from permanent natal data.

# Part III — Mathematics of competing influences

## 18. Beyond net scores

| Illustrative scenario | Support S | Constraint C | Net | Intensity | Coexistence |
|-----------------------|-----------|--------------|-----|-----------|-------------|
| High competing forces | 85        | 80           | 5   | 165       | 80          |
| Low competing forces  | 15        | 10           | 5   | 25        | 10          |

Both net +5, fundamentally different structures. Interactive laboratory: independently vary S and C from 0–100; plot support horizontally and constraint vertically. Quadrants describe limited influence, support dominant, constraint dominant and strong competing forces. Thresholds illustrative, not calibrated.

## 19. Candidate conflict measurements

| Descriptor            | Function           |
|-----------------------|--------------------|
| Net orientation       | S − C              |
| Combined intensity    | S + C              |
| Coexistence intensity | min(S,C)           |
| Absolute imbalance    | abs(S − C)         |
| Relative orientation  | (S − C)/(S + C)    |
| Relative balance      | 2 min(S,C)/(S + C) |

Relative functions undefined when S=C=0. Only apply to comparable appropriately normalised quantities. Do not add categorical qualifications, Virupas and centrality. None measures real-world outcome probability.

## 20. Conflict intensity versus significance

| Property              | Meaning                               |
|-----------------------|---------------------------------------|
| Intensity             | Magnitude of competing influences     |
| Relevance             | Importance to proposition             |
| Criticality           | Consequences for dependent structures |
| Resolution difficulty | Whether available rules reconcile it  |
| Persistence           | Remaining after modifications         |
| Sensitivity           | Changes under legitimate assumptions  |
| Reliability           | Confidence in calculations and rules  |

Prefer multidimensional profile to a premature Conflict Severity Index.

## 21. Conflict–Resolution Matrix

| Intensity | Limited resolvability                | Greater resolvability                      |
|-----------|--------------------------------------|--------------------------------------------|
| High      | Major unresolved: preserve findings  | Major reconcilable: apply qualified rules  |
| Low       | Minor unresolved: retain uncertainty | Minor reconcilable: routine reconciliation |

Unresolved conflict is not failure; unjustified resolution is.

# Part IV — Qualification and reconciliation

## 22. Proposition Alignment Test

| Dimension   | Question                        |
|-------------|---------------------------------|
| Subject     | Same entity?                    |
| Property    | Same analytical dimension?      |
| Proposition | Same specific question?         |
| Scope       | Same functional/domain context? |
| Methodology | Comparable methods?             |
| Time        | Same interval?                  |
| Conditions  | Compatible assumptions?         |

D1 constrained dignity and D9 favourable dignity can coexist. Different D1 signs from providers under identical inputs and conventions require computational investigation.

## 23. Conflict Classification Engine

| ID   | Class                       | Meaning                                     |
|------|-----------------------------|---------------------------------------------|
| CR01 | Compatible coexistence      | Both can hold                               |
| CR02 | Dimensional contrast        | Different properties                        |
| CR03 | Complementary findings      | Different parts of larger structure         |
| CR04 | Conditional opposition      | Compete under particular conditions         |
| CR05 | Modifying relationship      | Legitimate modification                     |
| CR06 | Competing influence         | Opposite directions on shared target        |
| CR07 | Methodological disagreement | Incompatible propositions across methods    |
| CR08 | Direct contradiction        | Cannot both hold under identical conditions |
| CR09 | Indeterminate relationship  | Insufficient information                    |

Relationship class independent of conflict family; cross-divisional findings may be compatible, contrasting or genuinely disagreeing.

## 24. Eight reconciliation mechanisms

| ID   | Mechanism                    | Treatment                                         |
|------|------------------------------|---------------------------------------------------|
| RM01 | Dimensional separation       | Capacity versus operating integrity               |
| RM02 | Scope separation             | Separate domains, frames and functions            |
| RM03 | Temporal separation          | Natal potential, activation and event timing      |
| RM04 | Conditional qualification    | Identify circumstances of applicability           |
| RM05 | Rule-based modification      | Verified K05 or classical rule                    |
| RM06 | Evidence authority           | K03 contextual authority, not universal hierarchy |
| RM07 | Computational reconciliation | Foundational data, conventions, versions          |
| RM08 | Preserved competing findings | Retain both where no legitimate resolution exists |

RM08 is intentional, not an error fallback.

## 25. Conflict Reconciliation Ledger

| Stage                    | Record                                    |
|--------------------------|-------------------------------------------|
| 01 Original findings     | All evidence and original states          |
| 02 Qualification         | Proposition, scope, relationship class    |
| 03 Applicable mechanisms | Eligible rules, dependencies, authority   |
| 04 Execution             | Qualified analytical operations only      |
| 05 Residual conflict     | What remains                              |
| 06 Status                | Result, limitations, unresolved questions |

REFINE must inspect the reconciliation process, not only its conclusion.

## 26. Residual Conflict Intelligence

Illustrative constraint 80, mitigation 25%: residual C = 80 × (1 − 0.25) = 60. Separate compensation 40 remains support 40, not a residual constraint of 20. Preserve original constraint, residual and compensating support. Interactive laboratory varies mitigation and compensation independently from 0–100, recomputing residual 80 × (1 − mitigation/100). This is candidate mathematics, not an approved astrological rule.

# Part V — Systemic Conflict Intelligence

## 27. Conflict networks

Root planetary constraint → Yoga A, Yoga B, Yoga C → three downstream conflict findings → shared-origin cluster. Distinct structural consequences may exist but original evidence counts once. Conflict Dependency Graph (CDG) derived from Natal Intelligence Graph and K05 interaction records.

## 28. Conflict clusters and root-cause intelligence

| Origin     | Meaning                                |
|------------|----------------------------------------|
| Primary    | Directly observed competing conditions |
| Relational | Qualified relationships                |
| Derived    | Analytical transformations             |
| Propagated | Downstream dependencies                |
| Emergent   | Architecture of interacting structures |

Identify root conflicts, downstream manifestations, shared origins and independent mechanisms. Five findings may be manifestations of one condition rather than five separate problems.

## 29. Conflict propagation

| Mandatory condition | Requirement             |
|---------------------|-------------------------|
| Connectivity        | Valid K04 relationship  |
| Applicability       | Relevant to target      |
| Transmission        | Qualified K05 mechanism |
| Lineage             | Retains original source |

Connectivity alone does not propagate conflict. Prevent repeated amplification in cycles.

## 30. Structural Conflict Fingerprints

Natal Conflict Signature (NCS) extends the Natal Structural Signature; multiple fingerprints may coexist. These describe model structure, not psychological diagnoses or predictions.

| Fingerprint                      | Description                                        |
|----------------------------------|----------------------------------------------------|
| Capacity–integrity contrast      | Strong capacity, operating constraints             |
| Authority–vulnerability contrast | Important planets with exposure                    |
| Divisional polarisation          | Material differences across relevant Vargas        |
| Configuration tension            | Supporting and constraining configurations coexist |
| Dependency tension               | Individual and dependency states differ            |
| Compensated constraint           | Alternative support despite weakness               |
| Concentrated conflict            | Common origin                                      |
| Distributed conflict             | Distinct mechanisms                                |
| Foundational tension             | Important foundational structures affected         |
| Methodological divergence        | Incompatible propositions across frameworks        |

# Part VI — Sensitivity and robustness

## 31. Stable versus sensitive conflicts

| Class                | Meaning                                   |
|----------------------|-------------------------------------------|
| Robust               | Persists across relevant tested scenarios |
| Boundary-sensitive   | Placement/classification boundary         |
| Convention-sensitive | Supported computational convention        |
| Method-sensitive     | Analytical framework                      |
| Rule-sensitive       | Particular rule definition                |
| Evidence-sensitive   | Changes when uncertain evidence resolved  |
| Context-sensitive    | Proposition or life context               |

Robust does not mean more negative; it means less dependent on tested assumptions. Connect to K06 sensitivity.

## 32. Conflict Stability Matrix

| Hypothetical conflict | Base | −5 min | +5 min | Alt. rule |
|-----------------------|------|--------|--------|-----------|
| D1–D9 contrast        | Yes  | Yes    | Yes    | Yes       |
| Yoga integrity        | Yes  | Yes    | Yes    | No        |
| Ascendant conflict    | Yes  | No     | Yes    | Yes       |
| KP divergence         | Yes  | No     | No     | Yes       |
| Dispositor conflict   | Yes  | Yes    | Yes    | Yes       |

Recompute evidence, relationships, interactions and classifications for valid scenarios; do not estimate stability from generic assumptions. In production distinguish not tested and indeterminate from absent.

## 33. Conflict status and uncertainty

| Dimension      | States                                                                    |
|----------------|---------------------------------------------------------------------------|
| Detection      | Established, provisional, suspected, indeterminate                        |
| Classification | Compatible, contrasting, competing, contradictory (summary of CR classes) |
| Reconciliation | Resolved, partially reconciled, unresolved, not required                  |
| Robustness     | Stable, sensitive, untested, indeterminate                                |

Keep dimensions independent: established, methodologically competing, partially reconciled and birth-time sensitive can coexist.

# Part VII — Chris 4 worked example

## 34. Jupiter Conflict Intelligence

| Earlier AstroWay finding    | Value                        |
|-----------------------------|------------------------------|
| D1 dignity                  | Capricorn, debilitated       |
| D9 dignity                  | Cancer, exalted              |
| Shadbala                    | 329.93 Virupas               |
| Classical requirement ratio | 84.6% (329.93/390)           |
| D1 dispositor               | Saturn                       |
| D9 dispositor               | Moon                         |
| House governance            | H2 and H5, Scorpio Ascendant |
| D1 occupation               | H3                           |

A: D1 versus D9 compatible cross-frame findings; investigate reinforcement or specific modification. B: D9 versus Shadbala dimensional contrast; investigate components. C: governance remains established despite condition; investigate H2/H5 deliverability. D: D1 Saturn and D9 Moon dependencies retain frame-specific roles. E: D1 collective core Jupiter → Saturn → Mars → Venus → Jupiter; investigate systemic exposure without assuming transmission throughout the core.

| Conflict              | Classification              | Treatment                   |
|-----------------------|-----------------------------|-----------------------------|
| D1–D9 dignity         | Cross-frame contrast        | Preserve both               |
| D9–Shadbala           | Dimensional contrast        | Investigate components      |
| Authority–condition   | Functional tension          | H2/H5 deliverability        |
| Dispositor conditions | Relational complexity       | Frame-specific dependencies |
| Collective core       | Potential systemic exposure | Qualify transmission        |
| Neecha Bhanga         | Potential modification      | Verify classical rules      |

Do not declare Jupiter universally good, bad, powerful, weak or incapable of outcomes. Earlier provider data, not fresh corrected foundational execution; independent calculation and rule verification outstanding.

# Part VIII — Chart Intelligence products

## 35. Conflict Intelligence Dashboard

Premium Competing Influences dashboard, ivory/gold visual concept, lock indicator and clickable tabs. Demo overview: 12 structural contrasts, 5 qualified modifications, 3 shared-origin clusters, 4 unresolved findings. These are invented interface demonstration counts, not chart results.

| Demo planet | Support | Constraint |
|-------------|---------|------------|
| Jupiter     | 82      | 65         |
| Saturn      | 65      | 80         |
| Mercury     | 76      | 30         |

| Tab               | Contents                                                                                    |
|-------------------|---------------------------------------------------------------------------------------------|
| Overview          | Counts and paired support/constraint bars                                                   |
| Planets           | Jupiter positional/divisional; Saturn authority/vulnerability; Mercury intrinsic/relational |
| Vargas            | D1–D9 dignity; D1–D10 domain differences; D9–D7 frame reinforcement                         |
| Modifications     | Original condition, qualifying rule, modified state, residual constraint                    |
| Methods           | Parashari functional/configurational; KP cuspal/stellar; Jaimini Karaka/Rashi               |
| Residual findings | Remaining constraint, independent support, unresolved disagreement                          |

## 36. Eighteen analytical products

| Product                                  | Reveals                                    |
|------------------------------------------|--------------------------------------------|
| Natal Conflict Signature                 | Distribution of competing natal findings   |
| Planetary Conflict Profiles              | Individual multidimensional contrasts      |
| Supporting–Constraining Influence Matrix | Independent competing influences           |
| Strength–Condition Matrix                | Capacity versus integrity                  |
| Authority–Vulnerability Matrix           | Structural exposure                        |
| Cross-Varga Conflict Matrix              | Relevant divisional contrasts              |
| Yoga Integrity Conflict Explorer         | Configuration versus participant condition |
| Yoga–Dosha Interaction Map               | Competing mechanisms                       |
| Modification Explorer                    | Original and modified conditions           |
| Residual Constraint Ledger               | Remaining after mitigation                 |
| Dependency Conflict Network              | Competing dependencies                     |
| Conflict Cluster Explorer                | Shared origins and downstream effects      |
| Functional Conflict Matrix               | Different planetary roles                  |
| Domain Conflict Map                      | Domain-specific competing structures       |
| Methodological Divergence Map            | Proposition-level differences              |
| Natal–Temporal Alignment Matrix          | Potential versus activation                |
| Conflict Stability Map                   | Sensitivity across scenarios               |
| Unresolved Findings Repository           | Preserved uncertainty                      |

Every entry clickable and traceable to evidence: why conflict exists, what it affects and whether reconciled.

# Part IX — Independent AI astrologers

## 37. Conflict-driven investigation

Frame question into propositions → retrieve supporting and constraining evidence → construct competing preliminary hypotheses → retrieve relevant conflicts → test alternative explanations, dependencies and modifications → reconcile where justified → pass complete structure to K10. Astrologers may prioritise different methodological, dependency or divisional investigations but share evidence integrity and uncertainty requirements.

## 38. Contrarian investigation

Challenge preliminary hypotheses: omitted evidence, shared lineage masquerading as independence, overstated modification, alternative methodological propositions, survival of strongest counterevidence. Purpose is robustness, not pessimism or automatic negative interpretation.

## 39. K07 and REFINE

| Conventional                   | Conflict-aware                           |
|--------------------------------|------------------------------------------|
| Compare narratives             | Compare explicit propositions            |
| Identify repeated conclusions  | Inspect independent lineage              |
| Select dominant interpretation | Evaluate contextual authority            |
| Merge contradictory narratives | Classify disagreement                    |
| Produce unified conclusion     | Reconcile only where justified           |
| Reduce uncertainty             | Preserve legitimate residual uncertainty |

Distinguish conclusions surviving counter-analysis from repeated agreement. Repetition is not independent confirmation.

# Part X — Engineering architecture

## 40. Conflict Intelligence Record

Conceptual TypeScript contract; reconcile with existing evidence, relationship, interaction and structural records before implementation.

interface ConflictIntelligenceRecord {

id: string; chartVersion: string;

conflictFamilies: string\[\]; relationshipClass: string;

subjectRefs: string\[\]; propositionRef: string;

analyticalScope: string;

supportingEvidenceRefs: string\[\];

constrainingEvidenceRefs: string\[\];

methodologyRefs: string\[\]; chartFrameRefs: string\[\];

temporalScopeRefs: string\[\];

alignmentAssessmentRef: string;

evidenceAuthorityRefs: string\[\];

originalStateRefs: string\[\]; interactionRefs: string\[\];

structuralFindingRefs: string\[\];

rootConflictRefs: string\[\]; dependentConflictRefs: string\[\];

independenceGroups: string\[\];

reconciliationRefs: string\[\]; residualFindingRefs: string\[\];

detectionStatus: string; reconciliationStatus: string;

robustnessStatus: string;

measurements: ConflictMeasurement\[\];

sensitivityRefs: string\[\]; unresolvedConditions: string\[\];

verificationStatus: string; ruleVersion: string;

rationale: string;

}

## 41. Reconciliation Execution Record

Separate record, never overwrite original conflict. Multiple attempts and alternative methodological reconciliations can be inspected without changing shared natal evidence.

interface ReconciliationExecution {

id: string; conflictRef: string;

mechanismId: string; applicableRuleRefs: string\[\];

originalFindingRefs: string\[\]; qualifyingEvidenceRefs: string\[\];

prerequisitesSatisfied: boolean;

unresolvedPrerequisites: string\[\];

modifiedFindingRefs: string\[\]; residualFindingRefs: string\[\];

preservedFindingRefs: string\[\];

executionStatus: string; verificationStatus: string;

methodology: string; ruleVersion: string; rationale: string;

}

Schema refinement note: unresolved prerequisites must not be conflated with failed prerequisites; final typed status contract remains open.

## 42. Deterministic versus investigative intelligence

| Capability                      | Execution                |
|---------------------------------|--------------------------|
| Inconsistent mathematical facts | Deterministic            |
| Different chart versions        | Deterministic            |
| Known dimensional contrasts     | Deterministic            |
| Shared evidence lineage         | Deterministic            |
| Approved modification rules     | Deterministic            |
| Shared dependency origins       | Deterministic            |
| Sensitivity recomputation       | Deterministic            |
| Complex question decomposition  | Investigative AI         |
| Competing hypotheses            | Investigative AI         |
| Novel methodological tensions   | Investigative AI         |
| Alternative explanations        | Investigative AI         |
| Unresolved interpretations      | Investigative AI and K10 |

AI-proposed conflicts remain hypotheses until evidence and rules qualify; no automatic promotion to permanent findings.

# Part XI — Governing principles and validation

## 43. Eighteen laws of Conflict Intelligence

| Law                         | Principle                                                      |
|-----------------------------|----------------------------------------------------------------|
| 01 Coexistence              | Supporting and constraining conditions may coexist.            |
| 02 Distinction              | Different dimensions are not interchangeable.                  |
| 03 Comparability            | Genuine contradiction requires aligned propositions.           |
| 04 Preservation             | Original findings remain accessible.                           |
| 05 Scope                    | Retain functional and domain context.                          |
| 06 Frame integrity          | Vargas retain methodological purposes.                         |
| 07 Methodological integrity | Methods retain valid internal rules.                           |
| 08 Conditionality           | Modifications require qualified prerequisites.                 |
| 09 Residuality              | Remaining constraints stay visible.                            |
| 10 Compensation             | Alternative support does not erase weakness automatically.     |
| 11 Independence             | Shared origins must not inflate evidence counts.               |
| 12 Propagation              | Qualified transmission required.                               |
| 13 Circularity              | Prevent indefinite amplification.                              |
| 14 Temporal integrity       | Natal architecture separate from activation.                   |
| 15 Computational priority   | Do not conceal mathematical discrepancies with interpretation. |
| 16 Sensitivity              | Examine relevant uncertainty and alternatives.                 |
| 17 Non-forced resolution    | Unresolved conflicts are legitimate.                           |
| 18 Epistemic integrity      | Measurements are not established real-world probabilities.     |

## 44. Engineering and validation requirements

| Test                                 | Expected behaviour                                |
|--------------------------------------|---------------------------------------------------|
| High strength and poor dignity       | Preserve dimensional contrast                     |
| Strong dignity and low Shadbala      | Preserve both                                     |
| D1 debilitation and D9 exaltation    | No automatic cancellation                         |
| Qualified Neecha Bhanga              | Preserve original and modified states             |
| Unqualified cancellation             | Reject modification                               |
| Independent compensation             | Preserve residual constraint                      |
| Strong Yoga, constrained participant | Distinguish existence and integrity               |
| Supporting Yoga and Dosha            | Preserve both unless valid interaction qualifies  |
| Strong peripheral planet             | Avoid inflated structural significance            |
| Constrained authority hub            | Identify qualified structural exposure            |
| Shared conflict origin               | Deduplicate root evidence                         |
| Independent mechanisms               | Preserve distinct evidence                        |
| Circular dependency                  | Prevent repeated amplification                    |
| Different domain propositions        | Avoid false contradiction                         |
| Different temporal scopes            | Preserve natal–temporal distinction               |
| Genuine methodological disagreement  | Preserve competing conclusions                    |
| Provider discrepancy                 | Route to foundational verification                |
| Missing critical data                | Indeterminate                                     |
| Birth-time-sensitive finding         | Recompute scenarios                               |
| Unresolved conflict                  | Do not force conclusion                           |
| Historical counterexample            | Preserve facts; revise hypotheses where justified |
| Chart correction                     | Invalidate affected records                       |
| Repeated execution                   | Reproduce deterministic findings                  |

Thresholds, normalisation, classical rule catalogue and methodological authority profiles remain open. Empirical predictive validation requires separate research.

## 45. Kernel integration

| Kernel                   | Question                                 |
|--------------------------|------------------------------------------|
| K01 Evidence             | What exists?                             |
| K02 State                | What condition is it in?                 |
| K03 Contextual Authority | What matters and why?                    |
| K04 Relational           | How is everything connected?             |
| K05 Interaction          | How do elements modify one another?      |
| K06 Structural           | What architecture emerges?               |
| K07 Conflict             | How do competing findings coexist?       |
| K08 Deliverability       | What potential can be expressed?         |
| K09 Temporal             | When are structures activated?           |
| K10 Adjudication         | What does evidence collectively support? |

## 46. Proposed foundation decisions

| Decision                           | Status              |
|------------------------------------|---------------------|
| Fourteen conflict families         | Adopt               |
| Proposition Alignment Test         | Adopt               |
| Nine relationship classes          | Adopt               |
| Eight reconciliation mechanisms    | Adopt               |
| Independent support and constraint | Adopt               |
| Reconciliation Ledger              | Adopt               |
| Residual Conflict Intelligence     | Adopt               |
| Conflict Dependency Graph          | Adopt               |
| Natal Conflict Signature           | Adopt               |
| Sensitivity testing                | Adopt               |
| Explicit unresolved states         | Mandatory           |
| Universal conflict score           | Defer               |
| Numerical weights and thresholds   | Defer               |
| Empirical predictive claims        | Separate validation |

Conceptual commitments, not implemented or calibrated rules.

## 47. Transition to K08 — Deliverability Intelligence

Existence asks whether a configuration is present; potency asks how powerful its mechanism is; integrity asks its condition; authority asks how consequential it is; reinforcement asks what supports it; constraint asks what limits it; conflict asks what competing influences coexist; deliverability asks what it can express within the model; activation asks when it becomes relevant. K08 should investigate the full chain of qualification, condition, dependencies, competing influences, functional relevance and capacity for expression rather than attach a prediction to a detected Yoga. Possibility-based reasoning must remain non-deterministic and distinguish model findings from empirical probability.

Documentation note: all 47 numbered topics retained; interactive visual demonstrations translated into static tables, formulas and descriptions. No new provider execution or independent validation performed. Earlier volumes unchanged.

<!-- DOC_SOURCE_END path="docs/specs/CosmicCouncil_K07_Conflict_Intelligence_v1.0_8e4a84a1.md" bytes="42313" -->

<!-- DOC_SOURCE_START path="docs/specs/CosmicCouncil_K08_Deliverability_Intelligence_v1.0.md" anchor="VOL02-K08-SPEC" sha256="5ae8df50a9e8e317d11d94f991409e1e3577b0ea56150055064458950dee2c95" bytes="54592" lines="935" line_endings="LF" trailing_newline="true" utf8_bom="false" status="AUTHORITATIVE_DESIGN_SPEC" -->
# Potential, capability, conditional manifestation and functional expression

Dedicated kernel specification • Version 1.0 • 28 November 2026

Companion to K01–K07. Conceptual design; not implemented or empirically calibrated. All demonstration values are hypothetical except explicitly identified earlier Chris 4 provider data. Astrology is not scientifically established as a predictive science.

# Part I — Foundational philosophy

## 1. Fundamental objective

The Deliverability Intelligence System (DIS) investigates the distinction between possessing an astrological indication and possessing the structural conditions necessary for its expression within a specified methodology. It bridges the Natal Structural Signature and possibility-based investigation. The existence of potential does not establish the capability to deliver it.

| Stage                   | Question                                                  |
|-------------------------|-----------------------------------------------------------|
| Existence               | Does the mechanism qualify?                               |
| Potency                 | How powerful is the underlying mechanism?                 |
| Integrity               | What condition are its components in?                     |
| Authority               | How consequential is it?                                  |
| Functional relevance    | What particular function does it influence?               |
| Deliverability          | Are structural conditions for expression present?         |
| Activation              | When does it become temporally relevant?                  |
| Practical manifestation | What actual circumstances permit or constrain expression? |

These are distinct properties, not interchangeable scores or a scientifically established causal sequence.

## 2. Potential versus deliverability

| Configuration | Potential | Deliverability | Interpretation                                   |
|---------------|-----------|----------------|--------------------------------------------------|
| A             | 95        | 35             | Exceptional potential, constrained expression    |
| B             | 75        | 85             | Substantial potential, supported expression      |
| C             | 90        | 90             | Strong potential and readiness                   |
| D             | 35        | 75             | Modest potential, favourable delivery conditions |

Illustrative scales only. High readiness cannot create potential that was never established. B may have more favourable delivery conditions than A despite lower potency. Apply the distinction to Yogas, periods and domains.

## 3. Deliverability is not favourability

| Orientation  | High deliverability              | Low deliverability               |
|--------------|----------------------------------|----------------------------------|
| Supporting   | Readily expressible support      | Constrained support              |
| Constraining | Readily expressible constraint   | Limited expression of constraint |
| Mixed        | Expressible competing influences | Restricted competing influences  |

A high Dosha deliverability assessment is not favourable planetary condition. Evaluate capability independently of orientation.

# Part II — Dimensions of Deliverability Intelligence

## 4. Sixteen deliverability dimensions

| ID    | Capability                             |
|-------|----------------------------------------|
| DLI01 | Intrinsic Deliverability               |
| DLI02 | Functional Deliverability              |
| DLI03 | Positional Deliverability              |
| DLI04 | Operating Deliverability               |
| DLI05 | Dependency Deliverability              |
| DLI06 | Divisional Deliverability              |
| DLI07 | Configuration Deliverability           |
| DLI08 | House Deliverability                   |
| DLI09 | Structural Pathway Deliverability      |
| DLI10 | Reinforcement and Resilience           |
| DLI11 | Constraint and Bottleneck Intelligence |
| DLI12 | Alternative Pathway Intelligence       |
| DLI13 | Domain Deliverability                  |
| DLI14 | Conditional Deliverability             |
| DLI15 | Temporal Deliverability                |
| DLI16 | Contextual Manifestation Readiness     |

Logical capabilities, not necessarily sixteen services or scores.

## 5. DLI01 — Intrinsic Deliverability

Draw on K02: Shadbala and components, positional integrity, operating and degree-specific conditions, modifications and planet-specific characteristics. PHI is planet-centred natal health; intrinsic deliverability is planet-and-function-centred capacity. PHI is independent of current activation; deliverability supplies input to activation assessment. General health does not establish what a planet can deliver.

## 6. DLI02 — Functional Deliverability

Assess distinct responsibilities: natural Karakatva, house governance, foundational authority, Yoga participation, stellar relationships, Jaimini roles and KP significations. D = D(planet, function, method, conditions). Extend with temporal/contextual overlays rather than treating deliverability as one permanent planetary attribute.

| Hypothetical Jupiter function | Illustrative value |
|-------------------------------|--------------------|
| Natural significations        | 78                 |
| Second-house governance       | 65                 |
| Fifth-house governance        | 82                 |
| Configuration participation   | 48                 |
| Dispositor responsibilities   | 57                 |

## 7. DLI03 — Positional Deliverability

Consider dignity, occupation, degree, functional relationships, house geometry and classical qualifications. Governance and occupation connect houses without establishing favourable or unfavourable consequences. Example: H2 lord in H11 establishes a potentially relevant Parashari wealth connection; investigate both houses, planet, dispositor, configurations and competing influences.

## 8. DLI04 — Operating Deliverability

Investigate combustion, retrogression, planetary war, Avasthas, lunar phase, motion, proximity and degree-sensitive constraints. Affect only functions and dimensions for which a rule establishes relevance. Retrogression does not always improve delivery; combustion does not always eliminate it; exaltation does not guarantee it; high Shadbala does not compensate for every constraint. K05 supplies modifications, K07 residual conflicts, K08 functional relevance.

## 9. DLI05 — Dependency Deliverability

K04 supplies relationships; K06 concentration, collective cores, vulnerabilities and alternatives. A substantial intrinsic capacity may coexist with a constrained required dependency. Alternative support does not remove mandatory prerequisites. Never transfer a generic percentage of dispositor health.

| Role         | Meaning                                 |
|--------------|-----------------------------------------|
| Mandatory    | Function requires dependency to qualify |
| Enabling     | Necessary or important mechanism        |
| Reinforcing  | Strengthens an existing mechanism       |
| Compensating | Separate support despite constraint     |
| Contextual   | Significance depends on proposition     |

## 10. DLI06 — Divisional Deliverability

Retain each Varga’s methodological purpose. Do not average dignity across all Vargas. Distinguish corroboration, reinforcement, conditional modification, competing indication and distinct domain mechanism.

| Frame        | Illustrative purpose    | Example status |
|--------------|-------------------------|----------------|
| D1 Rashi     | Primary natal mechanism | Established    |
| D9 Navamsa   | Relevant reinforcement  | Supportive     |
| D10 Dashamsa | Professional expression | Conditional    |
| D2 Hora      | Wealth assessment       | Mixed          |
| D7 Saptamsa  | Family functions        | Not assessed   |

## 11. DLI07 — Configuration Deliverability

Maintain a Configuration Deliverability Record (CDR) for each Yoga or Dosha. Formation does not guarantee expression; a weak participant does not automatically erase formation. Assess the precise role.

| Component                   | Purpose                                   |
|-----------------------------|-------------------------------------------|
| Formation validity          | Does it qualify?                          |
| Mechanism potency           | Underlying strength                       |
| Participant integrity       | Condition of relevant planets             |
| Role-specific integrity     | Capacity to perform required role         |
| Relationship integrity      | Defining relationships intact?            |
| External dependencies       | Other influential structures              |
| Modifications and conflicts | Reinforcement, limitation, transformation |
| Functional expression       | Propositions supported or constrained     |

Example: Dhana Yoga with supportive primary A, constrained mandatory B, supportive reinforcing C. Formation established; delivery conditionally constrained if the applicable rule makes B limiting.

## 12. DLI08 — House Deliverability

Create House Functional Deliverability Profiles for all twelve houses. Bhavabala alone is insufficient: assess lord, occupants, qualified aspects, significators, configurations, dispositors, applicable Ashtakavarga, divisional architecture and competing influences.

| Hypothetical H10 dimension | Value | Condition   |
|----------------------------|-------|-------------|
| House strength             | 82    | Substantial |
| House lord integrity       | 45    | Constrained |
| Occupant contribution      | 78    | Supportive  |
| Configuration integrity    | 58    | Mixed       |
| Divisional reinforcement   | 84    | Substantial |
| Dependency resilience      | 36    | Limited     |

Candidate finding: substantial house-level support coexists with governing and dependency constraints. Do not immediately reduce to a composite.

# Part III — Architecture of expression

## 13. DLI09 — Structural Pathway Deliverability

Functional Expression Pathways (FEPs) trace how a specific function is supported or constrained within the model. Include planets, governance, occupation, configurations, dependencies, modifications and divisional evidence. Wealth example: income H2/H11 governance; enterprise H7/H10 configurations; assets H4/H2 relevant Vargas. These are illustrative, not exhaustive classical rules. Distinguish income, accumulation, ownership, enterprise, inheritance and stability.

## 14. Serial, parallel and hybrid pathways

| Architecture | Structure                              | Implication                                      |
|--------------|----------------------------------------|--------------------------------------------------|
| Serial       | A → B → C                              | Required components qualify or function together |
| Parallel     | A, B, C → shared function              | Distinct alternatives; not every path required   |
| Hybrid       | Shared prerequisite → A/B/C → function | Common exposure despite multiple paths           |

Three wealth configurations sharing one compromised mandatory dependency are not three independent guarantees. Genuine distinct pathways may provide redundancy.

## 15. DLI10 — Reinforcement and Resilience

| Mechanism     | Effect                                            |
|---------------|---------------------------------------------------|
| Reinforcement | Strengthens qualified pathway                     |
| Mitigation    | Reduces specific constraint                       |
| Compensation  | Separate functional support                       |
| Redundancy    | Another viable pathway                            |
| Resilience    | Retained functionality under relevant constraints |

Domain resilience does not imply the original planet becomes healthier. Preserve PHI and original weakness.

## 16. DLI11 — Constraint and Bottleneck Intelligence

A weak component is a bottleneck only when a qualified structural relationship makes it limiting. Laboratory: A=90, B=80, C adjustable 0–100 (default 25). Mandatory hard-limit model gives min(90,80,C)=25; optional reinforcement leaves illustrative primary core at 80, additional contribution requires rule; alternative pathway preserves core 80 and alternative C separately. No universal weakest-planet rule.

## 17. DLI12 — Alternative Pathway Intelligence

When a career pathway is constrained, investigate H10 governance, Raja Yogas, H11 connections, natural significators, D10 and other method-specific mechanisms.

| Alternative   | Meaning                                                   |
|---------------|-----------------------------------------------------------|
| Equivalent    | Same specific proposition                                 |
| Complementary | Different component of larger domain                      |
| Apparent      | Shares underlying mechanism despite different description |

Only qualified distinct alternatives contribute to redundancy; do not manufacture resilience from duplicated evidence.

# Part IV — Domain Intelligence

## 18. DLI13 — Domain Deliverability

Decompose domains into propositions rather than generic scores. Independent support and constraint channels need not sum to 100.

| Illustrative Wealth Matrix | Support | Constraint |
|----------------------------|---------|------------|
| Income generation          | 88      | 32         |
| Wealth accumulation        | 76      | 48         |
| Financial stability        | 62      | 58         |
| Enterprise                 | 85      | 45         |
| Asset acquisition          | 72      | 35         |
| Speculative activity       | 48      | 78         |
| Resource retention         | 55      | 60         |

| Domain           | Candidate propositions                                                 |
|------------------|------------------------------------------------------------------------|
| Wealth           | Income, accumulation, retention, assets, enterprise, stability         |
| Career           | Employment, advancement, leadership, autonomy, recognition, enterprise |
| Relationships    | Formation, continuity, cooperation, intimacy, shared responsibilities  |
| Education        | Learning, formal education, specialisation, research, application      |
| Family           | Household, responsibilities, children-related indications              |
| Creativity       | Expression, artistic mechanisms, innovation, intellectual production   |
| Residence        | Property, relocation, geographical connections                         |
| Social influence | Networks, recognition, institutional participation                     |
| Spirituality     | Philosophical inquiry, contemplation, traditional indications          |

Proposed taxonomies, not approved rule mappings. Health, fertility, financial risk and relationship safety require particular care: no medical assessments, factual predictions or substitute for professional advice.

## 19. Domain potential versus domain deliverability

| Collection                | Contents                             |
|---------------------------|--------------------------------------|
| Domain potential          | Qualified natal mechanisms           |
| Supporting architecture   | Relevant independent pathways        |
| Constraining architecture | Limitations and conflicts            |
| Functional deliverability | Condition of expression mechanisms   |
| Structural resilience     | Alternative support and redundancy   |
| Critical dependencies     | Shared prerequisites and bottlenecks |
| Temporal alignment        | Period activation                    |
| Contextual readiness      | Actual circumstances                 |

Customers explore collections, astrologers retrieve relevant propositions, reports synthesise architecture from shared intelligence.

## 20. Domain–Planet Deliverability Matrix

| Planet  | Wealth | Career | Relations | Learning |
|---------|--------|--------|-----------|----------|
| Sun     | M      | S      | C         | M        |
| Moon    | M      | C      | S         | M        |
| Mars    | S      | S      | C         | C        |
| Mercury | S      | M      | M         | S        |
| Jupiter | M      | C      | M         | S        |
| Venus   | M      | M      | S         | C        |
| Saturn  | C      | M      | C         | M        |
| Rahu    | M      | S      | C         | M        |
| Ketu    | —      | C      | —         | M        |

Hypothetical: S supportive, M mixed, C constrained, — not assessed. Clicking a cell reveals functions, evidence, constraints, dependencies, modifications and rules. Matrix never replaces evidence.

# Part V — Conditional, temporal and contextual deliverability

## 21. DLI14 — Conditional Deliverability

| State          | Meaning                                        |
|----------------|------------------------------------------------|
| Established    | Required conditions qualify                    |
| Supported      | Supporting mechanisms established              |
| Constrained    | Limiting mechanisms established                |
| Conditional    | Specified prerequisites remain                 |
| Mixed          | Supporting and constraining mechanisms coexist |
| Indeterminate  | Necessary evidence missing or unresolved       |
| Not applicable | Does not address proposition                   |

States can coexist across dimensions: established formation, mixed integrity, conditional delivery, unassessed activation.

## 22. Deliverability Prerequisite Ledger

| Example condition               | Role                     | Status       |
|---------------------------------|--------------------------|--------------|
| Classical formation             | Mandatory                | Satisfied    |
| Required relationship           | Mandatory                | Satisfied    |
| Participant operating integrity | Limiting                 | Constrained  |
| Divisional reinforcement        | Optional support         | Established  |
| Cancellation                    | Conditional modification | Unresolved   |
| Period activation               | Temporal                 | Not assessed |

Rules must explicitly establish mandatory versus optional conditions; no automatic conversion of favourable conditions to requirements or weaknesses to failed prerequisites.

## 23. DLI15 — Temporal Deliverability

Active Mahadasha does not guarantee favourable delivery. Develop Planetary Period Deliverability Dossiers for chart-specific Dasha intervals.

| Property              | Question                                                    |
|-----------------------|-------------------------------------------------------------|
| Period authority      | Which period is active?                                     |
| Natal deliverability  | What functions can natal architecture support or constrain? |
| Period relevance      | Which functions matter to proposition?                      |
| Co-period interaction | How do MD, AD and lower lords interact?                     |
| Temporal activation   | Which natal mechanisms activate under selected rules?       |

## 24. Period Lord Interaction Matrix

| Hypothetical dimension | Jupiter MD  | Venus AD    |
|------------------------|-------------|-------------|
| Natal capacity         | Moderate    | Strong      |
| Functional relevance   | High        | High        |
| Dependency condition   | Mixed       | Mixed       |
| Configuration roles    | Primary     | Reinforcing |
| Domain deliverability  | Conditional | Supported   |

Joint investigation: house connections, mutual dependencies, configuration participation, competing functions, divisional conditions and temporal rules. Not actual Chris 4 period assessment. Do not average PHI scores. K09 develops temporal architecture.

## 25. DLI16 — Contextual Manifestation Readiness

Life Context & Anchors supplies actual employment, qualifications, industry, responsibilities, location, objectives and opportunities. Astrological model (potential, delivery, activation) and actual circumstances (choices, resources, opportunities, constraints) inform contextual interpretation, alternatives and uncertainty. Context is not an astrological measurement; it must not alter natal PHI, YSI or structural findings. Keep separate, permission-controlled; actual circumstances take precedence over unsupported assumptions.

# Part VI — Mathematical architecture

## 26. Reject arbitrary weights

Reject starting formula D = 0.3P + 0.2H + 0.2R + 0.3V (potency, health, relationships, divisional support). It assumes comparable measurements, additive/substitutable effects and justified coefficients. Select functions appropriate to qualified structural relationships.

## 27. Nine candidate mathematical mechanisms

| ID   | Mechanism                          | Application                              |
|------|------------------------------------|------------------------------------------|
| DM01 | Logical qualification              | Mandatory prerequisites                  |
| DM02 | Conditional applicability          | Scope-specific functions                 |
| DM03 | Hard limitation                    | Explicit limiting components             |
| DM04 | Soft limitation                    | Gradual constraints                      |
| DM05 | Complementary aggregation          | Distinct required contributions          |
| DM06 | Alternative pathways               | Redundant mechanisms                     |
| DM07 | Conditional reinforcement          | Qualified additional support             |
| DM08 | Competing influence representation | Independent support and constraint       |
| DM09 | Structural sensitivity             | Robustness under alternative assumptions |

Implement only after rule and analytical meaning are defined.

## 28. Mandatory qualification model

Q = A AND B AND C. Laboratory: each condition satisfied, failed or unknown. Any known failure → not qualified; otherwise any unknown → indeterminate; all satisfied → qualified. Establishes mechanism, not guaranteed outcome. Foundational to Yoga/Dosha rule engine.

## 29. Complementary versus substitutable components

For appropriately normalised comparable inputs: hard bottleneck D_limit = min(x₁,…,xₙ); geometric aggregation D_geom = (product of xᵢ)^(1/n); arithmetic D_mean = sum(xᵢ)/n. Hard cap only when qualified; geometric for complementary contributions without strict cap; arithmetic for genuinely additive/substitutable contributions.

| Laboratory inputs 90, 80, 20 | Result |
|------------------------------|--------|
| Arithmetic mean              | 63.3   |
| Geometric mean               | 52.4   |
| Hard bottleneck              | 20.0   |

Interactive concept: adjust each input 0–100 and compare results. Differences arise from model assumptions, not validated astrology. Registry must specify complementary, substitutable, mandatory, limiting or reinforcing role.

## 30. Potential–Deliverability Matrix

| Potential | Low deliverability    | High deliverability  |
|-----------|-----------------------|----------------------|
| High      | Constrained potential | Aligned potential    |
| Low       | Limited mechanism     | Efficient expression |

Plot potential vertically and deliverability horizontally, each configuration clickable. Separate supporting and constraining matrices. High readiness does not create potency.

## 31. Deliverability Gap (DG)

DG = P − D only where scales are legitimately comparable. Large positive gap describes potency relative to readiness; not lost income, unrealised success, missed opportunity or failure probability. Use categorical gaps and side-by-side profiles until scales justified.

## 32. Supporting and constraining deliverability

D = (D_S, D_C), independent channels.

| Illustrative structure | Support delivery | Constraint delivery | Finding                      |
|------------------------|------------------|---------------------|------------------------------|
| A                      | 85               | 20                  | Support greater readiness    |
| B                      | 85               | 80                  | Both substantial readiness   |
| C                      | 25               | 85                  | Constraint greater readiness |
| D                      | 20               | 15                  | Both limited readiness       |

B is not neutral merely because values are similar. Preserve competing mechanisms.

# Part VII — Systemic Deliverability Intelligence

## 33. Functional Expression Graph (FEG)

Proposition-specific projection of K04 Natal Intelligence Graph and K07 Conflict Dependency Graph; no separate graph database. Identify qualified mechanisms, required participants, dependencies, constraints, reinforcement and alternatives. Example: target → paths A/B/C → planets A/B/C; A and B share planet B; shared dependency and independent support are distinguished. Every relationship retains evidence lineage.

## 34. Pathway independence

Distinguish genuine diversity from repeated descriptions of same mechanism. Pathway Overlap Matrix example (hypothetical percentages):

| Path | A   | B   | C   | D   | E   |
|------|-----|-----|-----|-----|-----|
| A    | 100 | 80  | 15  | 10  | 45  |
| B    | 80  | 100 | 20  | 15  | 40  |
| C    | 15  | 20  | 100 | 75  | 10  |
| D    | 10  | 15  | 75  | 100 | 5   |
| E    | 45  | 40  | 10  | 5   | 100 |

A/B and C/D overlap clusters; E may be more distinct. Candidate Jaccard J(A,B)=\|E_A ∩ E_B\| / \|E_A ∪ E_B\| for canonical evidence sets. Similarity does not establish functional independence: same evidence can serve distinct functions; distinct sets may derive from same condition. Retain K01 lineage and K04 dependencies.

## 35. Functional Dependency Concentration (FDC)

Five favourable paths, four requiring one shared mechanism, versus five with distinct dependencies. Same path count, different redundancy. Concentration alone is not vulnerability; condition, role and replaceability matter. No approved FDC formula yet.

## 36. Functional stress testing

Test exclusion of disputed rules, valid birth-time alternatives, failed modifications, constrained dependency contribution and deduplication of apparent independent pathways. Do not remove actual planets; test robustness under legitimate assumptions.

| Hypothetical scenario  | Income    | Assets    | Retention |
|------------------------|-----------|-----------|-----------|
| Base                   | Supported | Supported | Mixed     |
| Modification excluded  | Supported | Mixed     | Limited   |
| Dependency constrained | Mixed     | Mixed     | Limited   |
| Alternative rule       | Supported | Mixed     | Mixed     |
| Birth-time scenario    | Supported | Supported | Mixed     |

Income is more robust in tested scenarios than retention; not a probability of financial success.

# Part VIII — Derived intelligence products

## 37. Natal Deliverability Signature (NDS)

| Collection                    | Contents                        |
|-------------------------------|---------------------------------|
| Planetary functional profiles | Function-specific delivery      |
| House profiles                | Twelve-house architecture       |
| Yoga deliverability           | Supporting mechanisms           |
| Dosha deliverability          | Constraining mechanisms         |
| Dominant pathways             | Structurally significant routes |
| Critical prerequisites        | Necessary conditions            |
| Dependency concentration      | Shared dependencies             |
| Bottleneck profiles           | Qualified limitations           |
| Alternative support           | Distinct compensating pathways  |
| Domain deliverability         | Proposition assessments         |
| Residual limitations          | Constraints after modifications |
| Functional robustness         | Sensitivity and resilience      |

Natal dataset; temporal/contextual overlays reference without rewriting.

## 38. Deliverability fingerprints

| Fingerprint              | Meaning                                      |
|--------------------------|----------------------------------------------|
| High-potency constrained | Substantial potential with limitations       |
| Structurally aligned     | Potency and delivery reinforce               |
| Efficient modest         | Modest potential, favourable delivery        |
| Dependency-limited       | Constrained required relationship            |
| Compensated              | Alternative support with original constraint |
| Redundant support        | Multiple qualified alternatives              |
| Concentrated             | Shared important prerequisites               |
| Distributed              | Diverse dependencies                         |
| Divisional reinforcement | Relevant cross-frame support                 |
| Competing                | Both orientations possess readiness          |
| Conditional              | Important prerequisites conditional          |
| Sensitive                | Changes under legitimate assumptions         |

Descriptive architecture, not personality categories or destiny.

# Part IX — Worked example: Chris 4

## 39. Jupiter functional deliverability

| Earlier AstroWay finding | Value                  |
|--------------------------|------------------------|
| D1 dignity               | Capricorn, debilitated |
| D9 dignity               | Cancer, exalted        |
| Shadbala                 | 329.93 Virupas         |
| Requirement ratio        | 84.6% (329.93/390)     |
| Governance               | H2 and H5              |
| D1 occupation            | H3                     |
| D1 dispositor            | Saturn                 |
| D9 dispositor            | Moon                   |

Earlier provider evaluation only; not a fresh corrected dataset execution. Independent verification and classical rule qualification outstanding.

## 40. Jupiter as second-house lord

| Layer                | Investigation                    |
|----------------------|----------------------------------|
| Qualification        | Verify governance and occupation |
| Intrinsic capacity   | Shadbala and components          |
| Positional integrity | D1 dignity and degrees           |
| Divisional condition | D9 and relevant wealth findings  |
| Dependency           | Saturn condition                 |
| Modification         | Verify Neecha Bhanga rules       |
| Configuration        | Qualified wealth mechanisms      |
| Conflict             | D1–D9 and quantitative contrasts |
| Alternative support  | Independent H2 mechanisms        |
| Residual constraints | Remaining after modifications    |

H2 governance and H3 occupation connect houses in relevant Parashari framework. Assess H2 function, not universal favourability.

## 41. Jupiter as fifth-house lord

Separate propositions, relevance, configuration roles, relationships and alternatives. Shared Shadbala, dignity and operating evidence may serve multiple functions without duplication as independent evidence. K01 evidence–impact separation.

## 42. Jupiter within collective dependency core

D1 sign-dispositor cycle: Jupiter → Saturn → Mars → Venus → Jupiter. Investigate relevant collective core dependencies, not automatic transmission of entire condition. Require qualified relationship, target and transmission rule.

## 43. Candidate Jupiter Deliverability Dossier

| Property                | Finding                                          |
|-------------------------|--------------------------------------------------|
| Natal capacity          | Below stated requirement                         |
| D1 positional condition | Debilitated                                      |
| D9 divisional condition | Exalted                                          |
| Functional authority    | H2/H5 governance                                 |
| Dependency architecture | Collective D1 core                               |
| Modification            | Requires classical qualification                 |
| Wealth deliverability   | Proposition-specific investigation required      |
| H5 deliverability       | Separate functional investigation required       |
| Configuration delivery  | Participant and relationship assessment required |
| Temporal delivery       | Period-specific investigation required           |
| Residual limitations    | Not established                                  |
| Overall conclusion      | Indeterminate pending qualified analysis         |

# Part X — Chart Intelligence experience

## 44. Interactive Deliverability Dashboard

Premium locked Chart Intelligence concept: ivory/gold interface, tabs Overview, Planets, Yogas & Doshas, Life domains, Pathways, Periods. Navigate from planets to configurations, functions, houses, domain propositions and periods. All preview counts and scores hypothetical.

| Overview metric        | Demo value |
|------------------------|------------|
| Qualified pathways     | 24         |
| Constrained mechanisms | 8          |
| Alternative pathways   | 6          |
| Critical dependencies  | 3          |

| Dominant functional structure | Potential | Delivery |
|-------------------------------|-----------|----------|
| Professional advancement      | 87        | 76       |
| Income generation             | 92        | 68       |
| Intellectual development      | 81        | 85       |
| Asset accumulation            | 75        | 43       |

Planets: select any of nine planets; drill into house governance, natural significations, configuration participation, dependency responsibilities, residual constraints and alternatives. Yogas/Doshas: Dhana Yoga substantial potential/conditional delivery; Raja Yoga qualified formation/supported delivery; constraining configuration established/limited delivery. Domains: wealth income/accumulation/retention; career advancement/leadership/enterprise; relationships partnership/cooperation/continuity; education learning/specialisation/research. Pathways: primary mechanisms, shared prerequisites, alternatives and bottlenecks. Periods: natal functions, lord relationships, activation and constraints; K09 supplies details.

## 45. Twenty Chart Intelligence products

| Product                             | Purpose                                |
|-------------------------------------|----------------------------------------|
| Natal Deliverability Signature      | Complete natal expression architecture |
| Planetary Functional Deliverability | Function-specific assessments          |
| House Deliverability Profiles       | Twelve-house conditions                |
| Yoga Deliverability Index           | Qualified supporting configurations    |
| Dosha Deliverability Index          | Qualified constraining configurations  |
| Potential–Deliverability Matrix     | Potency versus readiness               |
| Functional Expression Graph         | Traceable pathways                     |
| Deliverability Gap Explorer         | Potential–readiness contrasts          |
| Prerequisite Ledger                 | Necessary and optional conditions      |
| Functional Bottleneck Map           | Limiting relationships                 |
| Alternative Pathway Explorer        | Independent support                    |
| Pathway Overlap Matrix              | Shared evidence and mechanisms         |
| Dependency Concentration Profile    | Shared prerequisites                   |
| Domain Deliverability Matrices      | Proposition-specific architecture      |
| Domain–Planet Matrix                | Planetary participation                |
| Residual Constraint Explorer        | Remaining limitations                  |
| Functional Resilience Profile       | Retained support                       |
| Functional Robustness Matrix        | Sensitivity                            |
| Planetary Period Deliverability     | Natal functions of active lords        |
| Natal–Temporal Readiness Map        | Potential and activation alignment     |

Structured records, graphs and matrices valuable before composite scores. Numerical indices require established rules and models.

# Part XI — Integration with existing indices

## 46. PHI, PAI, AHI, YSI, DSI and Deliverability

| Product                   | Primary question                         |
|---------------------------|------------------------------------------|
| PHI                       | Planetary condition                      |
| PAI                       | Structural consequence                   |
| AHI                       | Foundational architecture condition      |
| YSI                       | Yoga potency and integrity               |
| DSI                       | Dosha potency and integrity              |
| Functional Deliverability | Capability to express specified function |
| Temporal Activation       | When mechanism becomes relevant          |

Keep separate to avoid circularity and duplicated evidence. Yoga potency, integrity and delivery individually accessible even if later composite offered.

## 47. Intelligence dependency architecture

K01 Evidence + K02 State + K03 Authority + K04 Relationships + K05 Interactions + K06 Structure + K07 Conflict → K08 Functional expression architecture → K09 Temporal and K10 Adjudication. Consume relevant records, not just final scores. K08 is synthesis, not isolated scoring.

# Part XII — Independent AI astrologers and predictive investigations

## 48. Deliverability-driven investigation

Example question: possibility of significant professional advancement in next two years. Different practitioners may use different methods but must distinguish potential, delivery, activation and circumstances.

| Stage                  | Action                                         |
|------------------------|------------------------------------------------|
| 1 Define proposition   | Advancement, leadership, income or transition? |
| 2 Natal potential      | Retrieve qualified mechanisms                  |
| 3 Functional delivery  | Assess mechanism and participant conditions    |
| 4 Expression pathways  | Prerequisites, dependencies, alternatives      |
| 5 Competing influences | K07 conflict records                           |
| 6 Temporal alignment   | K09 relevant periods                           |
| 7 Actual circumstances | Voluntarily supplied context                   |
| 8 Counter-analysis     | Competing hypotheses and omitted evidence      |
| 9 REFINE               | Evidence support and uncertainty               |

## 49. Possibility-based prediction

| Assessment              | Meaning                                              |
|-------------------------|------------------------------------------------------|
| Strongly supported      | Substantial relevant evidence and qualified delivery |
| Supported               | Meaningful supporting architecture                   |
| Conditionally supported | Prerequisites or timing remain                       |
| Mixed                   | Significant competing mechanisms                     |
| Constrained             | Material limitations                                 |
| Weakly supported        | Limited qualified support                            |
| Indeterminate           | Insufficient or unresolved evidence                  |

Astrological evidence support, not calibrated real-world probabilities. Never convert strongly supported into 85% promotion chance. Genuine probabilities require prospective outcome data, predefined predictions, comparison models and empirical calibration.

## 50. K08 and REFINE

Challenge potential confused with expression; missed mandatory prerequisite; optional weakness mistaken for bottleneck; shared evidence; compensation mistaken for cancellation; activation mistaken for favourable manifestation. REFINE adjudicates functional architecture, not merely narrative consolidation.

# Part XIII — Engineering architecture

## 51. Functional Deliverability Record

interface FunctionalDeliverabilityRecord {

id: string;

chartVersion: string;

subjectRefs: string\[\];

functionRef: string;

propositionRef: string;

methodologyRefs: string\[\];

chartFrameRefs: string\[\];

potentialFindingRefs: string\[\];

planetaryStateRefs: string\[\];

evidenceAuthorityRefs: string\[\];

prerequisiteRefs: string\[\];

relationshipRefs: string\[\];

interactionRefs: string\[\];

structuralFindingRefs: string\[\];

conflictRefs: string\[\];

primaryPathwayRefs: string\[\];

alternativePathwayRefs: string\[\];

supportingMechanismRefs: string\[\];

constrainingMechanismRefs: string\[\];

criticalDependencyRefs: string\[\];

bottleneckRefs: string\[\];

reinforcementRefs: string\[\];

compensationRefs: string\[\];

residualConstraintRefs: string\[\];

qualificationStatus: string;

deliverabilityStatus: string;

robustnessStatus: string;

measurements: DeliverabilityMeasurement\[\];

sensitivityRefs: string\[\];

unresolvedConditions: string\[\];

verificationStatus: string;

ruleVersion: string;

rationale: string;

}

Permanent natal record excludes mutable period assessments and private context; separate overlays.

## 52. Functional Expression Pathway Record

interface FunctionalExpressionPathway {

id: string;

chartVersion: string;

targetFunctionRef: string;

propositionRef: string;

methodologyRef: string;

ruleRefs: string\[\];

participantRefs: string\[\];

relationshipRefs: string\[\];

evidenceRefs: string\[\];

mandatoryComponentRefs: string\[\];

optionalComponentRefs: string\[\];

alternativeComponentRefs: string\[\];

dependencyRefs: string\[\];

sharedDependencyRefs: string\[\];

modificationRefs: string\[\];

conflictRefs: string\[\];

supportingFindingRefs: string\[\];

constrainingFindingRefs: string\[\];

qualificationStatus: string;

deliverabilityStatus: string;

lineageGroups: string\[\];

overlapAssessmentRefs: string\[\];

residualFindingRefs: string\[\];

sensitivityRefs: string\[\];

verificationStatus: string;

ruleVersion: string;

}

Traceable projection of evidence and relationships. No new permanent relationship without qualified rule.

## 53. Deliverability Prerequisite Record

interface DeliverabilityPrerequisite {

id: string;

pathwayRef: string;

ruleRef: string;

evidenceRefs: string\[\];

componentRole:

\| "mandatory" \| "enabling" \| "reinforcing"

\| "compensating" \| "alternative" \| "contextual";

qualificationStatus:

\| "satisfied" \| "failed" \| "conditional"

\| "indeterminate" \| "not_applicable";

limitationType:

\| "none" \| "hard_gate" \| "hard_cap"

\| "soft_constraint" \| "unresolved";

affectedFunctionRefs: string\[\];

modificationRefs: string\[\];

rationale: string;

ruleVersion: string;

}

Conceptual contracts require reconciliation with K01–K07. DeliverabilityMeasurement and status vocabularies require final definitions.

## 54. Four-layer deliverability repository

| Repository           | Contents                                             |
|----------------------|------------------------------------------------------|
| Natal                | Permanent versioned chart-derived findings           |
| Temporal             | Period-specific assessments referencing natal        |
| Contextual readiness | Permission-controlled actual circumstances           |
| Investigative        | Individual hypotheses and proposition investigations |

Shared facts. Independent minds. Different qualified interpretations must not silently modify shared natal intelligence.

## 55. Deterministic versus investigative execution

| Capability                              | Execution                |
|-----------------------------------------|--------------------------|
| Verify defined prerequisites            | Deterministic            |
| Identify qualified pathways             | Deterministic            |
| Retrieve planetary states               | Deterministic            |
| Trace dependencies and lineage          | Deterministic            |
| Detect shared mandatory components      | Deterministic            |
| Apply approved limitation functions     | Deterministic            |
| Compute approved overlap                | Deterministic            |
| Recompute sensitivity scenarios         | Deterministic            |
| Decompose questions                     | Investigative AI         |
| Propose alternative pathways            | Investigative AI         |
| Investigate methodological disagreement | Investigative AI         |
| Assess contextual relevance             | Investigative AI         |
| Formulate competing interpretations     | Investigative AI         |
| Adjudicate unresolved propositions      | K10 and investigative AI |

AI-proposed pathways remain hypotheses until evidence and rules qualify. No invented numerical delivery values or unsupported permanent conclusions.

# Part XIV — Governing principles

## 56. Twenty laws of Deliverability Intelligence

| Law                       | Principle                                                                                |
|---------------------------|------------------------------------------------------------------------------------------|
| 01 Potential              | Existence of potential does not establish expression.                                    |
| 02 Qualification          | Mandatory prerequisites must qualify before mechanism established.                       |
| 03 Functional specificity | Deliverability belongs to specified function or proposition.                             |
| 04 Distinction            | Capacity, condition, authority and deliverability separate.                              |
| 05 Orientation            | Supporting and constraining mechanisms both possess deliverability.                      |
| 06 Role specificity       | Assess actual structural roles.                                                          |
| 07 Dependency             | Relational limitations require qualified dependency mechanisms.                          |
| 08 Bottleneck             | Weak component not automatically limiting.                                               |
| 09 Alternative support    | Distinct qualified pathways independently accessible.                                    |
| 10 Compensation           | Alternative support does not erase original constraint.                                  |
| 11 Independence           | Shared evidence and dependencies must not inflate support.                               |
| 12 Divisional integrity   | Vargas retain methodological purposes.                                                   |
| 13 Residuality            | Remaining limitations survive assessment.                                                |
| 14 Conditionality         | Unresolved prerequisites explicit.                                                       |
| 15 Temporal separation    | Natal deliverability distinct from current activation.                                   |
| 16 Contextual separation  | Actual circumstances separate from natal measurements.                                   |
| 17 Noncircularity         | Derived deliverability must not recursively inflate inputs.                              |
| 18 Sensitivity            | Test material conclusions under relevant assumptions.                                    |
| 19 Traceability           | Connect assessments to evidence and rules.                                               |
| 20 Epistemic integrity    | Astrological deliverability is not scientifically established manifestation probability. |

## 57. Engineering acceptance tests

| Scenario                                   | Expected behaviour                        |
|--------------------------------------------|-------------------------------------------|
| Strong potential, weak delivery            | Preserve both                             |
| Modest potential, strong delivery          | Do not invent potential                   |
| Mandatory prerequisite fails               | Reject specific mechanism                 |
| Mandatory prerequisite unknown             | Indeterminate qualification               |
| Weak optional participant                  | Do not automatically reject               |
| Weak mandatory limiting participant        | Apply only qualified limitation           |
| Supporting Yoga, high delivery             | Preserve supporting orientation           |
| Dosha, high delivery                       | Preserve constraining orientation         |
| Strong Yoga, compromised integrity         | Separate formation and expression         |
| D1–D9 contrast                             | No automatic cancellation                 |
| Qualified modification                     | Preserve original and residual conditions |
| Alternative support                        | Do not erase planetary weakness           |
| Shared evidence across pathways            | Deduplicate contributions                 |
| Shared mandatory dependency                | Identify common exposure                  |
| Independent alternatives                   | Preserve redundancy                       |
| Circular dispositor network                | Prevent recursive amplification           |
| Same planet, different functions           | Distinct assessments                      |
| Different methods                          | Preserve method-specific findings         |
| Strong natal potential, limited activation | Preserve natal assessment                 |
| Active constrained period lord             | No assumed favourable manifestation       |
| Changed life circumstances                 | Update contextual overlay only            |
| Birth-time-sensitive pathway               | Recompute affected evidence               |
| Changed classical rule                     | Version and invalidate affected records   |
| Corrected chart                            | Invalidate affected findings              |
| Repeated deterministic execution           | Reproduce results                         |
| Unresolved conflicting evidence            | Preserve uncertainty                      |

# Part XV — Architectural commitments

## 58. Proposed foundation

| Decision                                     | Proposed status              |
|----------------------------------------------|------------------------------|
| Sixteen dimensions                           | Adopt                        |
| Potential–deliverability separation          | Mandatory                    |
| Deliverability–favourability separation      | Mandatory                    |
| Functional Expression Pathways               | Adopt                        |
| Functional Expression Graph                  | Adopt                        |
| Serial, parallel, hybrid models              | Adopt                        |
| Role-specific prerequisites                  | Mandatory                    |
| Functional Deliverability Records            | Adopt                        |
| Configuration Deliverability Records         | Adopt                        |
| House Deliverability Profiles                | Adopt                        |
| Domain Deliverability Matrices               | Adopt                        |
| Independent support and constraint channels  | Mandatory                    |
| Pathway overlap and dependency concentration | Adopt                        |
| Functional robustness testing                | Adopt                        |
| Natal Deliverability Signature               | Adopt                        |
| Temporal and contextual overlays             | Adopt                        |
| Universal Deliverability Score               | Defer                        |
| Numerical coefficients and thresholds        | Defer                        |
| Real-world probability estimates             | Require empirical validation |

Conceptual commitments only. Classical catalogue, domain mappings, mathematical functions, normalisation and parameters require development and verification. Coding agent must not invent them.

## 59. Kernel progress

| Kernel                            | Question                                |
|-----------------------------------|-----------------------------------------|
| K01 Evidence                      | What exists                             |
| K02 State                         | What condition it is in                 |
| K03 Contextual Evidence Authority | What matters and why                    |
| K04 Relational                    | How everything is connected             |
| K05 Interaction                   | How elements modify one another         |
| K06 Structural                    | What architecture emerges               |
| K07 Conflict                      | How competing findings coexist          |
| K08 Deliverability                | What structure is capable of expressing |
| K09 Temporal (next)               | When mechanisms become active           |
| K10 Adjudication (pending)        | What evidence collectively supports     |

## 60. Transition to K09 — Temporal Intelligence

When does a particular natal mechanism become relevant, and what exactly becomes activated? K09 goes beyond Vimshottari and transit calculation: MD, AD, PD and deeper hierarchies; chart-specific period lord functional delivery; temporal authority and activation networks; individual Yoga/Dosha activation; natal–temporal alignment; shared and competing period-lord mechanisms; transit reinforcement and constraint; multiple timing methods and convergence; temporal windows, persistence and sensitivity; historical life-event correspondence without retrospective overfitting; prospective investigations and evaluation. Transform Natal Structural Signature into Dynamic Temporal Structural Signature. K10 integrates independent investigations, counter-analysis, reconciliation and REFINE.

Documentation note: all 60 numbered topics retained in structured prose, tables and static representations of interactive concepts. This is a detailed specification, not a verbatim transcript or executable dashboard. No production implementation or new chart verification performed.

<!-- DOC_SOURCE_END path="docs/specs/CosmicCouncil_K08_Deliverability_Intelligence_v1.0.md" bytes="54592" -->

<!-- DOC_SOURCE_START path="docs/specs/CosmicCouncil_K09_Temporal_Intelligence_v1.0.md" anchor="VOL02-K09-SPEC" sha256="e74d5cb689e2751900f198a6180df7641da9086b8661503e590ee3997a006427" bytes="55706" lines="861" line_endings="LF" trailing_newline="true" utf8_bom="false" status="AUTHORITATIVE_DESIGN_SPEC" -->
# Planetary activation, temporal authority, dynamic structural alignment and possibility windows

Dedicated specification • Version 1.0 • 28 November 2026. Companion to K01–K08. Conceptual design, not production implementation. Astrological predictive validity is not scientifically established. Demonstration values are hypothetical unless explicitly identified as earlier provider data.

# Part I — Foundational philosophy

## 1. Natal architecture and temporal expression

Dynamic Temporal Intelligence System (DTIS) investigates what becomes activated, through which mechanisms, under which conditions, for how long and with what competing influences. Natal Structural Intelligence contains planetary states, authority, configurations, dependencies, competing influences, functional pathways, deliverability and resilience. Dynamic overlays contain periods, temporal authority, activation, transit interactions, co-period relationships, convergence, readiness and conflict. Together they form the Dynamic Temporal Structural Signature (DTSS). Natal findings remain immutable for a chart and analytical version; Jupiter Mahadasha does not change natal Jupiter PHI.

## 2. Eight properties of temporal expression

Keep each property independently accessible; activation of constrained potential differs from strong natal architecture with little current activation.

| Property / mechanism   | Specification                                             |
|------------------------|-----------------------------------------------------------|
| Natal existence        | Does the mechanism qualify?                               |
| Natal potency          | How substantial is it?                                    |
| Natal deliverability   | What structural conditions govern expression?             |
| Temporal authority     | Which entities become significant?                        |
| Activation             | Which mechanisms become relevant?                         |
| Temporal reinforcement | What additional timing indications support them?          |
| Temporal constraint    | What competing timing indications limit them?             |
| Contextual readiness   | What actual circumstances enable or constrain expression? |

## 3. Activation is not manifestation

An active house lord, Yoga or transit does not establish an event. Activation establishes temporal relevance within a method, not factual manifestation. Intense activation cannot manufacture unestablished natal potential.

| Mechanism | Potential | Deliverability | Activation | Interpretation                           |
|-----------|-----------|----------------|------------|------------------------------------------|
| A         | 95        | 35             | 90         | Activated constrained potential          |
| B         | 85        | 90             | 20         | Strong architecture, limited activation  |
| C         | 80        | 85             | 90         | Aligned indications                      |
| D         | 30        | 80             | 95         | Intensive activation of modest potential |

Hypothetical scales; no approved scoring formula.

# Part II — Architecture

## 4. Twenty temporal capabilities

Logical capabilities in one shared engine, not twenty services.

| ID   | Intelligence capability                 |
|------|-----------------------------------------|
| TI01 | Temporal Chronology Intelligence        |
| TI02 | Period Hierarchy Intelligence           |
| TI03 | Temporal Authority Intelligence         |
| TI04 | Period Lord Functional Intelligence     |
| TI05 | Co-Period Interaction Intelligence      |
| TI06 | Natal Activation Intelligence           |
| TI07 | Configuration Activation Intelligence   |
| TI08 | Dependency Activation Intelligence      |
| TI09 | Transit State Intelligence              |
| TI10 | Transit–Natal Interaction Intelligence  |
| TI11 | Transit–Period Alignment Intelligence   |
| TI12 | Multi-Clock Timing Intelligence         |
| TI13 | Temporal Convergence Intelligence       |
| TI14 | Temporal Conflict Intelligence          |
| TI15 | Temporal Window Intelligence            |
| TI16 | Persistence and Transition Intelligence |
| TI17 | Domain Temporal Intelligence            |
| TI18 | Temporal Sensitivity Intelligence       |
| TI19 | Historical Correspondence Intelligence  |
| TI20 | Prospective Investigation Intelligence  |

# Part III — Planetary period intelligence

## 5. TI01 — Temporal Chronology

Retain canonical UTC birth instant, verified coordinates, IANA timezone and historical offset, timing system and variant, starting Nakshatra/sign/reference, year-duration convention, unrounded period balance, exact boundaries, subdivision depth, source and calculation/method version. Use half-open intervals \[start,end). Verify continuity, nesting, ordering, expected durations, gaps and overlaps. Fractional balance and subdivision issues from foundational verification remain relevant.

## 6. TI02 — Period Hierarchy

Vimshottari hierarchy: Mahadasha → Antardasha → Pratyantardasha → Sookshma → Prana. Example Jupiter/Venus/Moon/Rahu/Mercury is illustrative, not verified. Lower levels do not automatically override higher levels. Separate chronological Period Interval Record from Period Analytical Record; methodology determines role and interaction.

## 7. TI03 — Temporal Authority

Natal authority is distinct from temporal authority. A structurally peripheral planet can be a primary period lord; a dominant natal planet may not be active. Secondary authority requires qualified relationships, not mere reachability.

| Property / mechanism | Specification                              |
|----------------------|--------------------------------------------|
| TA01                 | Primary period governance                  |
| TA02                 | Sub-period governance                      |
| TA03                 | Relevant natal functional responsibilities |
| TA04                 | Configuration participation                |
| TA05                 | Qualified dependency involvement           |
| TA06                 | Relevant stellar or sign relationships     |
| TA07                 | Transit-related involvement                |
| TA08                 | Methodology-specific timing significance   |

| Planet  | Illustrative natal authority | Illustrative temporal authority |
|---------|------------------------------|---------------------------------|
| Jupiter | 85                           | 95                              |
| Venus   | 72                           | 85                              |
| Saturn  | 92                           | 25                              |
| Mars    | 78                           | 40                              |
| Mercury | 55                           | 65                              |

## 8. TI04 — Period Lord Functional Intelligence

Period Lord Intelligence Dossier (PLID) retrieves chart-specific K08 functional deliverability rather than generic Mahadasha descriptions. Include natal capacity, health, integrity, vulnerabilities; natural significations, governance, occupancy, dignity; structural footprint; qualified configurations and roles; required, reinforcing and alternative dependencies; divisional condition; modifications and residual constraints; function-specific deliverability; co-period relationships. Same lord, different charts, different architecture.

## 9. TI05 — Co-Period Interaction

Do not average period-lord PHI or combine generic independent interpretations. Two strong lords may compete; moderately capable lords may jointly qualify a substantial configuration.

| Property / mechanism | Specification                       |
|----------------------|-------------------------------------|
| CPI01                | Shared house governance             |
| CPI02                | Functional complementarity          |
| CPI03                | Functional competition              |
| CPI04                | Positional relationships            |
| CPI05                | Applicable aspects                  |
| CPI06                | Directional planetary compatibility |
| CPI07                | Direct and indirect dependencies    |
| CPI08                | Shared configuration participation  |
| CPI09                | Modification relationships          |
| CPI10                | Relevant divisional relationships   |
| CPI11                | Shared structural vulnerabilities   |
| CPI12                | Proposition-specific deliverability |

## 10. Period Lord Interaction Matrix

Directional, function-specific cells link to underlying evidence. Natural friendship is not functional compatibility. S supporting, M mixed, C constraining; illustrative only.

| From / to | Jupiter | Venus | Moon | Rahu |
|-----------|---------|-------|------|------|
| Jupiter   | —       | S     | M    | C    |
| Venus     | M       | —     | S    | M    |
| Moon      | S       | M     | —    | C    |
| Rahu      | C       | S     | M    | —    |

# Part IV — Activation Intelligence

## 11. TI06 — Natal Activation

Activation is a traceable relationship between a timing mechanism and a natal entity, function or proposition. Every channel needs rule, target, applicability and lineage. Governance and configuration participation may share one mechanism; do not count twice.

| Property / mechanism | Specification                   |
|----------------------|---------------------------------|
| ACT01                | Planetary state                 |
| ACT02                | House governance                |
| ACT03                | House occupancy                 |
| ACT04                | Natural signification           |
| ACT05                | Configuration participation     |
| ACT06                | Dependency                      |
| ACT07                | Stellar relationship            |
| ACT08                | Divisional function             |
| ACT09                | Qualified transit               |
| ACT10                | Methodology-specific activation |

## 12. Natal Activation Graph (NAG)

Derive from Natal Intelligence Graph and Functional Expression Graph. Example: active Jupiter → H2/H5 governance and H3 occupancy → configurations (qualification required) and dependencies (transmission required) → functional expression pathways (natal deliverability retained) → proposition-specific temporal relevance. Every edge exposes why the mechanism is relevant; no automatic activation of all reachable nodes.

## 13. Direct, indirect and conditional activation

Classify direct (explicit timing rule), relational (qualified natal relationship), conditional (additional requirements), reinforcing (increases existing qualified relevance), unresolved (missing evidence/rule). No fixed weights; direct is not universally stronger than indirect.

## 14. Activation propagation

A_j = f(A_i, R_ij, Q_ij, M, P, t): originating activation, relationship, qualification, methodology, proposition and interval. Conceptual signature only. Connectivity does not establish temporal transmission; K04 and K05 govern eligibility and interaction.

## 15. TI07 — Configuration Activation

Configuration Activation Record (CAR) retains natal qualification, potency, integrity, deliverability, participant activation, defining relationship activation, reinforcement, temporal constraints, activation status and interval. Role-specific rules: hypothetical mandatory A and B, optional C. A+B qualify core; C reinforces if active. One mandatory role missing gives partial activation; neither gives unestablished core. This is not a universal rule requiring all Yoga participants to be period lords.

## 16. TI08 — Dependency Activation

Distinguish natal dependency relevant to investigation, independently acquired temporal authority, qualified activation transmission and modification by transit/co-period interaction. A dispositor does not automatically become an active period lord.

# Part V — Transit Intelligence

## 17. TI09 — Transit State

Transit State Record (TSR) is a separate time-dependent frame: longitude/latitude, speed/direction/station, zodiac convention, sign/Nakshatra/Pada, dignity, combustion/war/motion conditions, ingress/egress/stations/exact contacts, source/precision/version. Never overwrite natal condition with transit dignity.

## 18. TI10 — Transit–Natal Interaction

Preserve sign-based, degree-based and method-specific rules and shared lineage.

| Property / mechanism | Specification                         |
|----------------------|---------------------------------------|
| TNI01                | Transit through natal houses          |
| TNI02                | Transit through natal signs           |
| TNI03                | Relative to natal Moon                |
| TNI04                | Relative to natal Ascendant           |
| TNI05                | Conjunction with natal planets        |
| TNI06                | Applicable aspects                    |
| TNI07                | Natal stellar positions               |
| TNI08                | Sensitive degrees                     |
| TNI09                | Configuration participants            |
| TNI10                | Critical dependencies                 |
| TNI11                | Applicable Ashtakavarga relationships |
| TNI12                | Methodology-specific conditions       |

## 19. Degree-sensitive transit intelligence

For normalised longitudes, d = min(\|λ₁−λ₂\|, 360°−\|λ₁−λ₂\|); aspect deviation δ = \|d−θ\|. Exact geometry is distinct from astrological significance. Candidate proximity functions with threshold o: binary 100 if δ≤o else 0; linear 100 max(0,1−δ/o); quadratic 100 max(0,1−δ/o)². At o=6°, δ=2°: 100, 66.7, 44.4. Demonstration threshold range 1–12°, deviation 0–12°. No universal orb or curve adopted; rule-specific planet, aspect, function and method.

## 20. Applying and separating contacts

Equal angular deviation may represent approaching or separating phases. Negative derivative of deviation indicates approaching, positive separating. Handle stations, exact contacts and angular wraparound. Relative astrological significance is method-specific, not inferred from geometry.

## 21. Repeated transit contacts

Transit Interaction Episode groups related direct–retrograde–direct contacts. Retain exact times, motion, proximity intervals, station relationships and analytical conditions. Three contacts are phases of a mechanism, not automatically three independent confirmations.

## 22. TI11 — Transit–Period Alignment

Four layers: planetary (relevant period lord), functional (same function), structural (activated pathway/dependency), temporal (overlapping intervals). A trigger is a qualified relationship with explicit target, applicability and natal mechanism, not an event generator.

# Part VI — Multi-Clock Intelligence

## 23. TI12 — Multi-Clock Timing

Candidate clocks: Vimshottari, Yogini, Ashtottari, Tribhagi; Jaimini Chara and variants; qualified Nakshatra methods; KP significators/period lords/transits; sign and degree Gochar; Varshaphala/annual systems; Western secondary progressions, profections, solar arcs and returns; Kalachakra and specialised systems. Not all immediate integrations. Preserve eligibility (e.g. Ashtottari), conventions, verification and intellectual independence.

## 24. Temporal Clock Registry

Versioned clock identity/variant, mathematical convention, eligibility, granularity, primary entities, activation rules, proposition-specific authority, limitations, evidence lineage and verification. Never merge different variants silently.

## 25. Multi-Clock Timeline

Flagship parallel timeline: verified intervals per clock, click to inspect authority, natal functions, configurations, dependencies, conflicts and rationale. Original demo fixed sample tracks for Vimshottari, Jaimini, Yogini, transit episodes and KP; year selector only changed label. Production must calculate actual chronology.

| Illustrative track | Intervals (month index, zero-based) |
|--------------------|-------------------------------------|
| Vimshottari        | 0–4 Jupiter/Venus; 4–12 Jupiter/Sun |
| Jaimini            | 0–7 A; 7–12 B                       |
| Yogini             | 0–3 A; 3–9 B; 9–12 C                |
| Transit episodes   | 1–3.5 T1; 5–8 T2; 9–11 T3           |
| KP                 | 2–5 A; 7–10 B                       |

## 26. TI13 — Temporal Convergence

Seven dimensions: same proposition, compatible orientation, coherent mechanism, meaningful interval overlap, applicable methodology, natal deliverability, evidence independence. Same month and different functions is coincidence, not proposition-level convergence.

## 27. Temporal Convergence Matrix

Hypothetical professional advancement; S supporting, M mixed, C constraining, — not assessed. Divisional evidence is natal overlay, not an independent clock. Do not count green cells; assess authority, lineage and conflict.

| Method      | Apr | May | Jun | Jul | Aug |
|-------------|-----|-----|-----|-----|-----|
| Vimshottari | M   | S   | S   | M   | C   |
| Jaimini     | C   | M   | S   | S   | M   |
| KP          | —   | M   | S   | M   | —   |
| Gochar      | C   | S   | M   | C   | M   |
| Divisional  | M   | M   | M   | M   | M   |

## 28. Temporal overlap mathematics

For A=\[a₁,a₂), B=\[b₁,b₂), intersection L∩=max(0,min(a₂,b₂)−max(a₁,b₁)); union L∪=L_A+L_B−L∩; Jaccard J_T=L∩/L∪; directional containment C_A\|B=L∩/L_A. Long periods and contained short contacts may have low Jaccard. Example A=\[1,9), B=\[4,7): overlap 3 months, Jaccard 37.5%, B within A 100%. Original interactive example varied B start and length within 12 months. These are chronology measurements, not probability.

## 29. Temporal evidence independence

Distinguish computational, methodological, evidence and empirical independence. Vimshottari and stellar analysis may share Moon Nakshatra; multiple transit assessments may share one position. Convergence is an analytical finding, not validation.

# Part VII — Temporal Conflict Intelligence

## 30. TI14 — Temporal Conflict

Extend K07 Proposition Alignment Test to temporal scope and method. Different functions or intervals may not conflict.

| Property / mechanism | Specification                                           |
|----------------------|---------------------------------------------------------|
| TC01                 | Natal potential versus activation                       |
| TC02                 | Natal deliverability versus activation                  |
| TC03                 | Primary versus subordinate period functions             |
| TC04                 | Competing co-period lord mechanisms                     |
| TC05                 | Period versus transit indications                       |
| TC06                 | Competing transit mechanisms                            |
| TC07                 | Supporting versus constraining configuration activation |
| TC08                 | Cross-method timing disagreement                        |
| TC09                 | Temporal boundary disagreement                          |
| TC10                 | Short-term versus long-term indications                 |
| TC11                 | Birth-time-sensitive timing disagreement                |
| TC12                 | Astrological indications versus actual circumstances    |

## 31. Competing temporal influences

Maintain vector T(t)=(T_S(t),T_C(t)). High support and high constraint are not neutral. Illustrative monthly profile below; no approved scale.

| Month | Support | Constraint |
|-------|---------|------------|
| Jan   | 35      | 45         |
| Feb   | 45      | 55         |
| Mar   | 60      | 50         |
| Apr   | 78      | 45         |
| May   | 90      | 75         |
| Jun   | 88      | 82         |
| Jul   | 76      | 40         |
| Aug   | 68      | 30         |
| Sep   | 52      | 45         |
| Oct   | 48      | 70         |
| Nov   | 55      | 65         |
| Dec   | 72      | 35         |

## 32. Temporal Reconciliation Ledger

Preserve original indications; align proposition and interval; assess methodological authority; investigate qualified modifications; preserve residual conflict; test sensitivity; adjudicate what can and cannot be concluded. Never resolve conflict for convenience.

# Part VIII — Windows and dynamic structure

## 33. TI15 — Analytical Temporal Windows (ATWs)

Intervals of specified support, constraint or activation under defined rules. Nine types: activation, reinforcement, convergence, constraint, conflict, transition, conditional, sensitivity, contextual opportunity. Last requires actual opportunity information, not chart alone.

## 34. Anatomy of a temporal window

Retain entry, alignment, transition, exit; nested primary activation, additional reinforcement and competing constraints. Record proposition, natal mechanism, primary timing condition, reinforcement, residual constraints and boundary sensitivity. Example professional advancement with qualified functional pathways and overlapping indications; not a favourable rating or event date.

## 35. Temporal segmentation

Event-driven boundaries: period transitions, stations/direction changes, sign/Nakshatra ingress, proximity entry/exit, exact contacts, annual/methodological transitions, confirmed contextual events. Merge/sort boundaries into atomic intervals. Reuse unchanged states; continuous degree measurements may still require evaluation within intervals.

## 36. Adaptive temporal resolution

Years/major periods for life architecture; major/subperiods for multi-year career; subperiods and relevant episodes for twelve months; lower levels and contacts for focused short-term questions; exact timestamps for degree research. Avoid unnecessary five-level timelines and hourly transits. Computational precision is not predictive accuracy.

## 37. TI16 — Persistence and Transition

Distinguish peak intensity, duration, cumulative exposure, recurrence, continuity and transition rate. Brief concentrated, persistent moderate and recurrent mechanisms differ. Hypothetical curves below.

| Month | Brief | Persistent | Repeated |
|-------|-------|------------|----------|
| 1     | 0     | 30         | 0        |
| 2     | 0     | 45         | 30       |
| 3     | 15    | 55         | 75       |
| 4     | 95    | 60         | 25       |
| 5     | 20    | 65         | 10       |
| 6     | 0     | 65         | 50       |
| 7     | 0     | 65         | 85       |
| 8     | 0     | 60         | 30       |
| 9     | 0     | 55         | 15       |
| 10    | 0     | 50         | 75       |
| 11    | 0     | 40         | 35       |
| 12    | 0     | 25         | 0        |

## 38. Cumulative temporal exposure

E=∫I(t)dt over interval; E_S=∫T_S(t)dt and E_C=∫T_C(t)dt separately. Requires justified comparable intensity scales. Describes intensity over time, not cumulative real-world effects. Until justified, report duration and recurrence independently.

## 39. Temporal transitions

Temporal Transition Record (TTR): outgoing/incoming authority, continuing/newly relevant/losing relevance mechanisms, shared dependencies and applicable rules. Example A functions 1,2,3; configurations X,Y; dependency P. B functions 2,4,5; Y,Z; P. Continuing 2,Y,P; new 4,5,Z; losing primary relevance 1,3,X. Exact chronological boundary does not imply instantaneous life change. No universal Dasha Sandhi duration or blending.

# Part IX — Domain Temporal Intelligence

## 40. TI17 — Dynamic Domain Matrix

Extend K08 domain deliverability into time. Separate income, accumulation, retention, enterprise, assets and stability; no single favourable wealth period. Hypothetical indications, not financial forecasts.

| Function            | Q1  | Q2  | Q3  | Q4  |
|---------------------|-----|-----|-----|-----|
| Income generation   | M   | S   | S   | M   |
| Accumulation        | C   | M   | S   | S   |
| Resource retention  | M   | C   | C   | M   |
| Enterprise          | C   | S   | M   | S   |
| Assets              | —   | M   | S   | M   |
| Financial stability | M   | M   | C   | S   |

## 41. Domain–period relationship

D_T=D(P,I,M,C): proposition, interval, methodology, qualified conditions. Jupiter–Venus can differ for professional advancement, education, relationships and accumulation. No universal favourable/unfavourable period.

## 42. Dynamic Temporal Structural Signature

Sixteen collections; reproducible by chart version, rule version, timing convention and requested interval.

| Property / mechanism        | Specification                            |
|-----------------------------|------------------------------------------|
| Temporal chronology         | Verified period and transit intervals    |
| Active authority structure  | Primary and secondary temporal authority |
| Period lord profiles        | Chart-specific functions                 |
| Co-period interactions      | Relationships among active lords         |
| Activated natal entities    | Planets, houses and relationships        |
| Activated configurations    | Qualified Yoga and Dosha mechanisms      |
| Activated dependencies      | Relevant prerequisites                   |
| Transit state               | Interval-specific architecture           |
| Transit–natal relationships | Qualified contacts                       |
| Timing convergence          | Aligned multi-clock findings             |
| Temporal conflicts          | Competing and unresolved indications     |
| Functional windows          | Proposition-specific intervals           |
| Persistence profiles        | Duration, recurrence, continuity         |
| Domain alignment            | Relevant life propositions               |
| Sensitivity profiles        | Robustness under assumptions             |
| Residual limitations        | Remaining constraints and uncertainty    |

## 43. Temporal structural fingerprints

Twelve descriptive classifications, not event predictions.

| Property / mechanism                 | Specification                                   |
|--------------------------------------|-------------------------------------------------|
| Concentrated activation              | Multiple mechanisms depend on one active entity |
| Distributed activation               | Distinct mechanisms become relevant             |
| Aligned expression                   | Natal deliverability and timing align           |
| Constrained activation               | Relevant natal limitations                      |
| Competing activation                 | Support and constraint coexist                  |
| Persistent reinforcement             | Extended relevant indications                   |
| Brief concentrated alignment         | Short qualified overlap                         |
| Recurrent activation                 | Related mechanisms repeatedly relevant          |
| Transition-dominant structure        | Significant state changes                       |
| Methodologically divergent structure | Applicable clocks disagree                      |
| Dependency-limited period            | Shared constrained prerequisite                 |
| Sensitive temporal structure         | Findings change under legitimate assumptions    |

# Part X — Temporal Sensitivity

## 44. TI18 — Sensitivity Intelligence

Seven dimensions: birth instant; location/timezone; astronomical convention (ayanamsa, nodes, ephemeris); period convention (balance/duration); methodological variant; rule sensitivity; model sensitivity. Exact dates can be fragile. Propagate only affected records.

## 45. Robust Core and Possible Envelope

For valid scenarios W₁…Wₙ, W_core=intersection of all W_i; W_envelope=union of all W_i. Core is common to every tested scenario; envelope present in at least one. Not statistical confidence intervals. If no common interval, report it. Original demo varied hypothetical birth uncertainty ±0–30 minutes and shifted windows illustratively; actual shifts require calculation.

## 46. Temporal Robustness Matrix

Hypothetical alternative scenarios; July relatively stable, exact intersection requires finer chronology.

| Scenario               | May | Jun | Jul | Aug |
|------------------------|-----|-----|-----|-----|
| Recorded birth         | C   | S   | S   | C   |
| Earlier birth          | S   | S   | M   | —   |
| Later birth            | —   | M   | S   | S   |
| Alternative rule       | C   | M   | S   | C   |
| Alternative convention | —   | S   | S   | M   |

# Part XI — Historical and Prospective Intelligence

## 47. TI19 — Historical Correspondence

Voluntary Life Context & Anchors: employment, relocation, marriage, enterprise, education and other transitions. Map historical timing without retrospective overfitting. Flexible searches can explain almost anything; correspondence is not predictive validity.

## 48. Historical Event Anchor Record

Unique event identity, specific category/proposition, date or interval, precision, factual description, user/authorised source, confirmed/approximate/unverified status, actual context, privacy access and retention. Separate interpretation from user-confirmed fact.

## 49. Historical temporal mapping

Illustrative anchors: 2015 education completed; 2018 professional transition; 2021 relocation; 2023 business formation; 2026 new role. Map confirmed anchors to historical Dasha hierarchy, transits and qualified rules. Record relevant and absent indications, alternatives and counterexamples. Do not search indefinitely for convenient matches.

## 50. Historical safeguards

Eight safeguards: predefined eligible rules; specific event categories; preserve date precision; counterexamples including periods without events; ordinary alternative causes; no clock switching solely to match; independent development/evaluation data; authorised context and privacy. Correspondence is not causation.

## 51. Birth-time rectification

Defer authoritative automated rectification. Compare candidate times with predefined rules and anchors only as research. Correspondence does not prove birth time. Separate scenario; original record intact until explicit customer correction.

## 52. TI20 — Prospective Investigation

Optional repository: timestamped immutable proposition, evaluation interval, outcome criteria, natal and timing evidence, competing evidence, original support classification, rule version, known context, outcome occurred/not occurred/partial/unknown. Never rewrite original assessment retrospectively.

## 53. Predictive evaluation architecture

Four distinct layers: computational verification (positions and chronology); methodological verification (rule application); analytical robustness (alternative assumptions); empirical evaluation (prospective performance against appropriate comparisons). Accurate calculations and convergence do not prove predictive validity. Calibrated probabilities require predefined outcomes, base rates, sufficient sample sizes, comparison models and independent evaluation. Until then describe astrological evidence support, not real-world probability.

# Part XII — Mathematical architecture

## 54. Twelve mathematical mechanisms

Separate exact operations from astrological assumptions in rule registry.

| Property / mechanism | Specification                  |
|----------------------|--------------------------------|
| TM01                 | Interval algebra               |
| TM02                 | Hierarchical interval trees    |
| TM03                 | Event-driven segmentation      |
| TM04                 | Angular geometry               |
| TM05                 | Motion and root finding        |
| TM06                 | Conditional qualification      |
| TM07                 | Graph traversal                |
| TM08                 | Set similarity and containment |
| TM09                 | Lineage-aware clustering       |
| TM10                 | Time-dependent functions       |
| TM11                 | Integration and persistence    |
| TM12                 | Scenario analysis              |

## 55. No universal activation multiplier

Reject universal Manifestation=P×D×A: assumes compatible scales, multiplicative relationship and necessary limiting components without justification. Retain vector F(t)=(P,D,A(t),R(t),C(t),U(t)): potential, deliverability, activation, reinforcement, constraints, unresolved conditions/sensitivity. Components need not be numeric.

## 56. Activation aggregation and independence

Exact duplicate: count once. Shared mechanism: preserve lineage and dependency. Distinct reinforcement: qualified rule only. Independent pathway: retain separate mechanism. K01 lineage, K03 authority, K05 interaction and K07 conflict govern aggregation; no generic addition.

## 57. Temporal graph cycles

Stage A direct temporal facts → B qualified primary activation → C qualified relational activation → D collective structures without recursive inflation → E functional temporal profiles with deliverability/conflict. Stable relationship IDs, visited-path tracking, bounded traversal. Future numerical propagation requires validation.

# Part XIII — Chris 4 worked example

## 58. Jupiter temporal architecture

Earlier AstroWay reference, not rerun or independently verified: D1 Capricorn H3 debilitated; D9 Cancer exalted; Shadbala 329.93 V / 390 V = 84.6%; H2/H5 governance; D1 Saturn dispositor, D9 Moon. Provider snapshot 27 November 2026:

| Level           | Lord    | Reported interval         |
|-----------------|---------|---------------------------|
| Mahadasha       | Jupiter | 2 Jun 2018 – 2 Jun 2034   |
| Antardasha      | Venus   | 15 Apr 2026 – 14 Dec 2028 |
| Pratyantardasha | Moon    | 12 Nov 2026 – 1 Feb 2027  |
| Sookshma        | Rahu    | 23 Nov – 5 Dec 2026       |

## 59. Analytical investigation

Assess Jupiter primary and Venus secondary functions, Moon/Rahu lower-level relevance, natal condition, qualified functional pathways, co-period relationships, configuration activation, dependency requirements, divisional architecture, verified transit alignment, conflicts and actual context.

## 60. Collective dependency core

Jupiter → Saturn → Mars → Venus → Jupiter. Both reported MD and AD lords belong to same D1 dispositor core. This establishes shared structural context, not activation of whole cycle, favourable period or manifestation. Saturn/Mars are dependencies, not automatically period lords.

## 61. Candidate temporal dossier

Primary Jupiter; secondary Venus; four-planet core; Jupiter below stated Shadbala requirement; D1/D9 contrast; H2/H5 governance. Co-period deliverability requires role-specific investigation; configuration activation requires rules; dependency transmission not established; transits and multi-clock convergence not assessed; robustness requires scenarios; event conclusion indeterminate.

# Part XIV — Chart Intelligence experience

## 62. Interactive Temporal Intelligence Dashboard

Premium warm ivory/gold dashboard, selectable 1/3/10-year horizon, tabs Overview, Periods, Activation, Transits, Windows, Domains, Timing systems. Overview example Jupiter–Venus, 18 mechanisms, 6 configurations, 4 dependencies, 7 competing mechanisms and separate support/constraint curves (all demonstration data). Periods show lord responsibilities/condition/relationships; activation shows planetary footprint, houses, Yogas/Doshas, dependencies; transits show state, contacts, episodes, alignment; windows show convergence, constraint, transition, sensitivity; domains show wealth, career, relationships, education, residence; methods show chronology/rules/findings/limitations. Click interval → lord → condition → functional pathway → configurations/dependencies/conflicts/windows. Demo controls did not calculate data; production must.

## 63. Twenty-four proposed products

Many can be delivered without proprietary numerical scores.

| Property / mechanism                  | Specification                         |
|---------------------------------------|---------------------------------------|
| Dynamic Temporal Structural Signature | Complete interval architecture        |
| Multi-Clock Timeline                  | Parallel verified chronologies        |
| Planetary Period Intelligence Dossier | Chart-specific lord profiles          |
| Temporal Authority Matrix             | Relevant authority                    |
| Co-Period Interaction Matrix          | Active lord relationships             |
| Natal Activation Graph                | Traceable pathways                    |
| Planetary Activation Footprint        | Relevant functions                    |
| House Activation Matrix               | House mechanisms                      |
| Yoga Activation Explorer              | Supporting configuration activation   |
| Dosha Activation Explorer             | Constraining configuration activation |
| Dependency Activation Map             | Prerequisites                         |
| Transit State Explorer                | Astronomical and analytical state     |
| Degree Contact Explorer               | Exact angles                          |
| Transit Episode Timeline              | Repeated contacts and motion          |
| Natal–Transit Alignment               | Natal interactions                    |
| Transit–Period Alignment              | Timing relationships                  |
| Temporal Convergence Matrix           | Proposition-specific alignment        |
| Temporal Conflict Map                 | Competing indications                 |
| Temporal Window Explorer              | Qualified intervals                   |
| Temporal Persistence Profile          | Duration, continuity, recurrence      |
| Dynamic Domain Matrix                 | Time-dependent functions              |
| Period Transition Explorer            | Continuing and changing structures    |
| Temporal Sensitivity Map              | Alternative scenarios                 |
| Historical Correspondence Explorer    | Authorised anchors and timing         |

# Part XV — Independent astrologers and REFINE

## 64. Temporal investigation workflow

Example: professional change over three years. 1 define specific proposition; 2 establish natal architecture; 3 assess deliverability; 4 select applicable clocks; 5 retrieve verified chronology; 6 trace activation; 7 examine transit reinforcement and conflict; 8 identify windows; 9 counter-analysis and alternatives; 10 sensitivity; 11 actual voluntary context; 12 REFINE/adjudicate. Different practitioners select different methods, not different chronological facts.

## 65. Individual temporal philosophies

Parashari: periods/lordships/configurations; KP: stellar significators/cuspal propositions; Jaimini: sign periods/Karakas; Nakshatra: stellar timing; divisional: domain deliverability; transit: motion/contacts/episodes; synthesiser: qualified convergence; challenger: counter-analysis/sensitivity. Orientations not rigid restrictions. Shared chronology, independent temporal reasoning.

## 66. K09 and REFINE

Check confusion of active period with favourable manifestation; missing natal deliverability; repeated contacts counted independently; shared evidence inflation; mismatched propositions; overlooked conflicts/alternative windows; inapplicable clocks; precision presented as certainty; birth/convention sensitivity; retrospective fitting. REFINE accesses original chronology, natal evidence, activation and investigations, not only final prose.

# Part XVI — Engineering architecture

## 67. TemporalIntervalRecord

interface TemporalIntervalRecord {  
id: string;  
chartVersion: string;  
clockRef: string;  
conventionRef: string;  
startUtc: string;  
endUtcExclusive: string;  
parentIntervalRef?: string;  
childIntervalRefs: string\[\];  
hierarchyLevel: number;  
governingEntityRefs: string\[\];  
calculationSourceRef: string;  
calculationVersion: string;  
precision: string;  
verificationStatus: string;  
limitations: string\[\];  
}

Chronological record excludes speculative interpretation and mutable context.

## 68. TemporalActivationRecord

interface TemporalActivationRecord {  
id: string;  
chartVersion: string;  
intervalRefs: string\[\];  
clockRefs: string\[\];  
sourceEntityRefs: string\[\];  
targetEntityRefs: string\[\];  
functionRef?: string;  
propositionRef?: string;  
activationChannel: string;  
activationClassification: string;  
natalEvidenceRefs: string\[\];  
relationshipRefs: string\[\];  
prerequisiteRefs: string\[\];  
deliverabilityRefs: string\[\];  
interactionRefs: string\[\];  
conflictRefs: string\[\];  
qualificationStatus: string;  
activationStatus: string;  
supportingFindingRefs: string\[\];  
constrainingFindingRefs: string\[\];  
lineageGroups: string\[\];  
sensitivityRefs: string\[\];  
unresolvedConditions: string\[\];  
ruleRef: string;  
ruleVersion: string;  
verificationStatus: string;  
rationale: string;  
}

## 69. TransitInteractionRecord

interface TransitInteractionRecord {  
id: string;  
chartVersion: string;  
transitEntityRef: string;  
natalEntityRefs: string\[\];  
transitFrameRef: string;  
natalFrameRef: string;  
relationshipType: string;  
methodologyRef: string;  
intervalRef: string;  
exactContactUtc?: string;  
angularSeparationDeg?: number;  
aspectDeviationDeg?: number;  
motionPhase?: string;  
episodeRef?: string;  
targetFunctionRefs: string\[\];  
activationRefs: string\[\];  
periodAlignmentRefs: string\[\];  
evidenceRefs: string\[\];  
modificationRefs: string\[\];  
qualificationStatus: string;  
verificationStatus: string;  
ruleRef: string;  
ruleVersion: string;  
}

Keep astronomical measurements separate from proposed effects.

## 70. AnalyticalTemporalWindow

interface AnalyticalTemporalWindow {  
id: string;  
chartVersion: string;  
propositionRef: string;  
functionRefs: string\[\];  
windowType: string;  
startUtc: string;  
endUtcExclusive: string;  
clockRefs: string\[\];  
intervalRefs: string\[\];  
natalPotentialRefs: string\[\];  
deliverabilityRefs: string\[\];  
activationRefs: string\[\];  
reinforcementRefs: string\[\];  
constraintRefs: string\[\];  
convergenceRefs: string\[\];  
conflictRefs: string\[\];  
prerequisiteRefs: string\[\];  
criticalDependencyRefs: string\[\];  
overlapAssessmentRefs: string\[\];  
sensitivityRefs: string\[\];  
robustCoreIntervalRefs: string\[\];  
possibleEnvelopeIntervalRefs: string\[\];  
residualLimitations: string\[\];  
assessmentStatus: string;  
robustnessStatus: string;  
ruleVersion: string;  
verificationStatus: string;  
rationale: string;  
}

## 71. TemporalConvergenceRecord

interface TemporalConvergenceRecord {  
id: string;  
chartVersion: string;  
propositionRef: string;  
clockRefs: string\[\];  
findingRefs: string\[\];  
intervalRefs: string\[\];  
propositionAlignmentStatus: string;  
orientationAlignmentStatus: string;  
methodologyApplicabilityStatus: string;  
overlapMeasurements: { intersectionDurationSeconds: number; unionDurationSeconds: number; jaccardSimilarity?: number };  
sharedEvidenceRefs: string\[\];  
independentMechanismRefs: string\[\];  
deliverabilityRefs: string\[\];  
conflictRefs: string\[\];  
sensitivityRefs: string\[\];  
convergenceStatus: string;  
unresolvedConditions: string\[\];  
ruleVersion: string;  
rationale: string;  
}

## 72. Six logical repositories

Reference K01–K08 rather than duplicate them.

| Property / mechanism      | Specification                                  |
|---------------------------|------------------------------------------------|
| Chronology                | Verified period and astronomical intervals     |
| Temporal State            | Time-dependent planetary and structural states |
| Activation                | Qualified natal activation relationships       |
| Temporal Assessment       | Windows, convergence, conflicts and domains    |
| Historical Context        | Permission-controlled anchors                  |
| Prospective Investigation | Immutable assessments and outcome records      |

## 73. Efficient temporal computation

T1 permanent verified natal Dasha chronology cached; T2 scheduled astronomical states/contact boundaries; T3 deterministic temporal intelligence; T4 proposition-specific individual investigations. Cache by chart version, convention, interval and rule version subject to licensing. Public ephemeris reusable when conventions match; chart-specific interactions private. Retrieve relevant evidence rather than sending entire timeline to LLM; allow expansion.

## 74. Deterministic versus investigative execution

Deterministic: verified chronology, nesting, angular separation, verified numerical contact finding, overlap, approved activation rules, dependency traversal, shared evidence, segmentation, scenario computation. Investigative AI: proposition decomposition, qualified methodology selection, alternative hypotheses, contextual interpretation. K10 and AI adjudicate conflict. Separate statistical research evaluates empirical performance. LLM must never invent dates, positions or exact contacts; request calculations.

# Part XVII — Governing principles

## 75. Twenty-four laws

Mandatory design principles.

| Property / mechanism        | Specification                                                                    |
|-----------------------------|----------------------------------------------------------------------------------|
| 01 Chronological integrity  | Begin with verified chronology.                                                  |
| 02 Convention integrity     | Keep conventions and variants explicit.                                          |
| 03 Natal permanence         | Temporal changes do not rewrite natal findings.                                  |
| 04 Authority distinction    | Natal and temporal authority separate.                                           |
| 05 Activation distinction   | Activation does not establish manifestation.                                     |
| 06 Deliverability           | Active mechanisms retain natal expression conditions.                            |
| 07 Functional specificity   | Address specified functions or propositions.                                     |
| 08 Role specificity         | Retain distinct lord and participant roles.                                      |
| 09 Conditional transmission | Propagate only through qualified relationships.                                  |
| 10 Noncircularity           | No recursive amplification through cycles.                                       |
| 11 Methodological integrity | Preserve clock rules and applicability.                                          |
| 12 Independence             | Shared evidence must not inflate convergence.                                    |
| 13 Proposition alignment    | Overlap alone is not convergence.                                                |
| 14 Competing influences     | Keep support and constraint independent.                                         |
| 15 Transit separation       | Natal and transit states distinct.                                               |
| 16 Episode integrity        | Repeated related contacts share lineage.                                         |
| 17 Temporal resolution      | Match granularity to investigation.                                              |
| 18 Persistence              | Intensity, duration and recurrence distinct.                                     |
| 19 Sensitivity              | Expose material uncertainty.                                                     |
| 20 Contextual integrity     | Actual circumstances take precedence over unsupported assumptions.               |
| 21 Historical integrity     | Retrospective correspondence does not establish prediction.                      |
| 22 Prospective integrity    | Do not rewrite forward-looking assessments retrospectively.                      |
| 23 Traceability             | Connect findings to evidence and rules.                                          |
| 24 Epistemic integrity      | Astrological timing support is not scientifically established event probability. |

## 76. Engineering acceptance tests

Required before authoritative production use.

| Property / mechanism                | Specification                           |
|-------------------------------------|-----------------------------------------|
| Exact period boundary               | One active interval per level and clock |
| Adjacent periods                    | No unintended gaps or overlaps          |
| Nested subdivisions                 | Children within parent                  |
| Fractional birth balance            | Preserve unrounded value                |
| Equivalent timezone representations | Same instant and chronology             |
| Alternative Dasha convention        | Separate versioned results              |
| Inapplicable timing system          | Reject or mark not applicable           |
| Unknown eligibility                 | Indeterminate                           |
| Active weak planet                  | No assumed favourable expression        |
| Strong inactive mechanism           | Preserve natal potency                  |
| Partial Yoga activation             | Specific participant rules              |
| Optional participant inactive       | Do not automatically reject core        |
| Dependency activation               | Qualified transmission required         |
| Circular dependency                 | Terminate without inflation             |
| Shared activation evidence          | Deduplicate mechanism                   |
| Transit crosses 0°                  | Correct angular separation              |
| Applying/separating contacts        | Distinguish phases                      |
| Station near contact                | Handle changing motion                  |
| Repeated retrograde contacts        | Shared episode lineage                  |
| Sign versus degree rules            | Keep methods distinct                   |
| Transit state changes               | Natal PHI unchanged                     |
| Same date different propositions    | No convergence                          |
| Same mechanism across clocks        | Account for shared lineage              |
| Short window within long period     | Correct containment and overlap         |
| Support and constraint overlap      | Preserve both channels                  |
| Birth-time uncertainty              | Recompute affected scenarios            |
| No shared robust window             | Report absence                          |
| Changed life context                | Context overlay only                    |
| Approximate historical date         | Preserve uncertainty                    |
| Historical counterexample           | Retain non-matches                      |
| Prospective outcome recorded        | Preserve original assessment            |
| Corrected birth chart               | Invalidate affected records             |
| Rule version changes                | Recompute affected derived intelligence |
| Identical deterministic inputs      | Identical records                       |
| Unverified chronology               | No authoritative assessment             |

# Part XVIII — Architectural commitments

## 77. Proposed decisions

Conceptual commitments; classical activation catalogue, eligibility, quantitative models, thresholds and cross-method authority policies require development and verification. Coding agent must not invent them.

| Property / mechanism                   | Specification                |
|----------------------------------------|------------------------------|
| Twenty temporal capabilities           | Adopt                        |
| Natal/temporal repository separation   | Mandatory                    |
| Verified hierarchical chronology       | Mandatory                    |
| Temporal Authority                     | Adopt                        |
| Period Lord Dossiers                   | Adopt                        |
| Co-Period Interaction                  | Adopt                        |
| Natal Activation Graph                 | Adopt                        |
| Role-specific configuration activation | Mandatory                    |
| Conditional dependency activation      | Mandatory                    |
| Separate transit state                 | Adopt                        |
| Degree-sensitive contacts              | Adopt                        |
| Repeated contact episodes              | Adopt                        |
| Multi-Clock Timing                     | Adopt                        |
| Timing methodology registry            | Mandatory                    |
| Proposition-specific convergence       | Mandatory                    |
| Independent influence channels         | Mandatory                    |
| Analytical Temporal Windows            | Adopt                        |
| Event-driven segmentation              | Adopt                        |
| Dynamic Temporal Structural Signature  | Adopt                        |
| Domain Temporal Matrices               | Adopt                        |
| Sensitivity and robust windows         | Adopt                        |
| Historical safeguards                  | Mandatory                    |
| Prospective repository                 | Optional research            |
| Automated rectification                | Defer                        |
| Universal activation score             | Defer                        |
| Universal transit coefficients         | Defer                        |
| Calibrated event probabilities         | Require empirical validation |

# Part XIX — Complete architecture and transition

## 78. Complete analytical architecture

Foundational chart engine → K01 Evidence, K02 State, K03 Authority, K04 Relationships, K05 Interactions, K06 Structure, K07 Conflict, K08 Deliverability → K09 chronology, authority, activation networks, transits, convergence, conflict, windows, historical correspondence → K10 independent investigations, counter-analysis and REFINE → Chart Intelligence, individual AI astrologers, premium reports. Shared intelligence backbone; structured data, independent interpretation and synthesis respectively.

## 79. Kernel progress

Nine of ten conceptual specifications designed; K01–K08 previously documented, K09 proposed, K10 next. This is conceptual progress, not implementation or scientific validation.

## 80. Transition to K10 — Adjudication Intelligence

Determine what the evidence collectively supports: independent parallel investigations, proposition decomposition, methodological autonomy, competing hypotheses, sufficiency, counter-analysis, missing evidence, convergence adjudication, uncertainty and multi-stage REFINE. Establish when investigation is complete, when to expand and when no conclusion is justified. No production code, earlier documents or runtime configuration modified.

Documentation note: This is a structured reconstruction of all 80 numbered sections, not a verbatim transcript. Interactive graphics are represented by static data, formulas and functional descriptions. Candidate scores and thresholds are illustrative; independent computational verification and empirical evaluation remain outstanding.

<!-- DOC_SOURCE_END path="docs/specs/CosmicCouncil_K09_Temporal_Intelligence_v1.0.md" bytes="55706" -->

