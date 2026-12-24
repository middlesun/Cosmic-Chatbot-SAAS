import React from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  MinusCircle,
  ShieldCheck,
} from 'lucide-react';
import PricingSection from '../PricingSection';
import {
  EpistemicNote,
  ObservatoryBannerShell,
  ResearchSectionHeader,
} from '../ResearchPrimitives';

export interface ComparisonAndCtaSectionsProps {
  onOpenIntakeModal?: () => void;
}

type CellStatus = 'full' | 'limited' | 'unverified';

interface BenchmarkRow {
  num: string;
  dimension: string;
  calculators: { label: string; status: CellStatus };
  genericAi: { label: string; status: CellStatus };
  cosmicCouncil: { label: string; status: CellStatus };
}

const BENCHMARK_ROWS_15: BenchmarkRow[] = [
  {
    num: '01',
    dimension: 'Classical birth chart calculations',
    calculators: { label: 'Standard Ephemeris', status: 'full' },
    genericAi: { label: 'Unverified / Hallucinated', status: 'unverified' },
    cosmicCouncil: { label: 'Full Multi-System Engine', status: 'full' },
  },
  {
    num: '02',
    dimension: 'Detailed planetary conditions',
    calculators: { label: 'Limited / Static', status: 'limited' },
    genericAi: { label: 'Unverified / Generic', status: 'unverified' },
    cosmicCouncil: { label: 'Full Multi-System Engine', status: 'full' },
  },
  {
    num: '03',
    dimension: 'Multidimensional planetary health',
    calculators: { label: 'Limited / Static', status: 'limited' },
    genericAi: { label: 'Unverified / Generic', status: 'unverified' },
    cosmicCouncil: { label: 'Full Multi-System Engine', status: 'full' },
  },
  {
    num: '04',
    dimension: 'House strength and vulnerability',
    calculators: { label: 'Raw Bhavabala Only', status: 'limited' },
    genericAi: { label: 'Unverified / Generic', status: 'unverified' },
    cosmicCouncil: { label: 'Full Multi-System Engine', status: 'full' },
  },
  {
    num: '05',
    dimension: 'Yoga potency and Dosha mitigation',
    calculators: { label: 'Boolean Checklist Only', status: 'limited' },
    genericAi: { label: 'Unverified / Generic', status: 'unverified' },
    cosmicCouncil: { label: 'Full Multi-System Engine', status: 'full' },
  },
  {
    num: '06',
    dimension: 'Planetary dependency analysis',
    calculators: { label: 'Limited / Static', status: 'limited' },
    genericAi: { label: 'Unverified / Generic', status: 'unverified' },
    cosmicCouncil: { label: 'Full Multi-System Engine', status: 'full' },
  },
  {
    num: '07',
    dimension: 'Structural chart intelligence',
    calculators: { label: 'Limited / Static', status: 'limited' },
    genericAi: { label: 'Unverified / Generic', status: 'unverified' },
    cosmicCouncil: { label: 'Full Multi-System Engine', status: 'full' },
  },
  {
    num: '08',
    dimension: 'Functional deliverability',
    calculators: { label: 'Limited / Static', status: 'limited' },
    genericAi: { label: 'Unverified / Generic', status: 'unverified' },
    cosmicCouncil: { label: 'Full Multi-System Engine', status: 'full' },
  },
  {
    num: '09',
    dimension: 'Interactive analytical exploration',
    calculators: { label: 'Limited / Static', status: 'limited' },
    genericAi: { label: 'Text-Only Prompts', status: 'unverified' },
    cosmicCouncil: { label: 'Full Multi-System Engine', status: 'full' },
  },
  {
    num: '10',
    dimension: 'Evidence traceability',
    calculators: { label: 'Manual Cross-Lookup', status: 'limited' },
    genericAi: { label: 'Unverified / Opaque', status: 'unverified' },
    cosmicCouncil: { label: 'Full Multi-System Engine', status: 'full' },
  },
  {
    num: '11',
    dimension: 'Chart sensitivity analysis',
    calculators: { label: 'Limited / Static', status: 'limited' },
    genericAi: { label: 'Unverified / Generic', status: 'unverified' },
    cosmicCouncil: { label: 'Full Multi-System Engine', status: 'full' },
  },
  {
    num: '12',
    dimension: 'Multi-method timing analysis',
    calculators: { label: 'Isolated Dasha Lists', status: 'limited' },
    genericAi: { label: 'Unverified / Generic', status: 'unverified' },
    cosmicCouncil: { label: 'Full Multi-System Engine', status: 'full' },
  },
  {
    num: '13',
    dimension: 'Personalised AI consultations',
    calculators: { label: 'Limited / Static', status: 'limited' },
    genericAi: { label: 'Unverified / Generic', status: 'unverified' },
    cosmicCouncil: { label: 'Full Multi-System Engine', status: 'full' },
  },
  {
    num: '14',
    dimension: 'Multiple birth chart profiles',
    calculators: { label: 'Limited / Single View', status: 'limited' },
    genericAi: { label: 'Unverified / Stateless', status: 'unverified' },
    cosmicCouncil: { label: 'Full Engine (10 / 100 / 200)', status: 'full' },
  },
  {
    num: '15',
    dimension: 'Comprehensive reports',
    calculators: { label: 'Template Fill Only', status: 'limited' },
    genericAi: { label: 'Unverified / Generic', status: 'unverified' },
    cosmicCouncil: { label: 'Full Multi-System Engine', status: 'full' },
  },
];

const EPISTEMIC_DISTINCTIONS_8: Array<{ pair: string; clarification: string }> = [
  {
    pair: 'Strength ≠ Health ≠ Authority ≠ Importance',
    clarification: 'Intrinsic dignity, operating condition, lordship scope, and network centrality are scored independently.',
  },
  {
    pair: 'Yoga Presence ≠ Potency / Integrity',
    clarification: 'Qualifying participant capacity and intervening afflictions determine expression beyond textbook matching.',
  },
  {
    pair: 'Potential ≠ Deliverability',
    clarification: 'Latent chart combinations remain separated from house, sub-lord, and Dasha capacity to deliver outcomes.',
  },
  {
    pair: 'Reinforcement ≠ Cancellation',
    clarification: 'Repeated thematic indicators strengthen pattern weight without erasing underlying structural constraints.',
  },
  {
    pair: 'Compensation ≠ Modification',
    clarification: 'Independent buffering avenues differ cleanly from rule-based Neecha Bhanga alteration of the natal planet.',
  },
  {
    pair: 'Activation ≠ Manifestation',
    clarification: 'Temporal windows show when natal mechanisms turn analytically active—never guaranteed real-world outcomes.',
  },
  {
    pair: 'Convergence ≠ Predictive Certainty',
    clarification: 'Agreement across Parashari, KP, and Jaimini increases internal analytical coherence, not deterministic certainty.',
  },
  {
    pair: 'Computational Dependability ≠ Predictive Validity',
    clarification: 'Robustness against birth-time or frame shifts gauges structural stability, distinct from empirical prediction.',
  },
];

const renderStatusCell = (cell: { label: string; status: CellStatus }, highlightCol = false) => {
  const icon =
    cell.status === 'full' ? (
      <CheckCircle2 className="h-4 w-4 text-[#2D6A4F] shrink-0" aria-hidden="true" />
    ) : cell.status === 'limited' ? (
      <MinusCircle className="h-4 w-4 text-[#665E53] shrink-0" aria-hidden="true" />
    ) : (
      <AlertCircle className="h-4 w-4 text-[#7A3E36] shrink-0" aria-hidden="true" />
    );

  return (
    <div
      className={`inline-flex items-center gap-2 font-research-body text-xs sm:text-[13px] ${
        highlightCol && cell.status === 'full'
          ? 'font-semibold text-[#3D3830]'
          : cell.status === 'unverified'
            ? 'text-[#7A3E36]'
            : 'text-[#5C5449]'
      }`}
    >
      {icon}
      <span>{cell.label}</span>
    </div>
  );
};

const ComparisonAndCtaSections: React.FC<ComparisonAndCtaSectionsProps> = ({
  onOpenIntakeModal,
}) => {
  return (
    <>
      {/* ==================================================================== */}
      {/* SECTION 22: PLATFORM COMPARISON (#comparison)                        */}
      {/* ==================================================================== */}
      <section
        id="comparison"
        className="scroll-mt-24 border-t border-[#3D3830]/10 bg-[#F1ECE3]/55 py-20 lg:py-28"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
          <ResearchSectionHeader
            eyebrow="CAPABILITY BENCHMARK"
            headline="Conventional Calculators vs. Generic AI vs. CosmicCouncil"
            description="Standard software generates raw astronomical tables; general-purpose chatbots improvise interpretation without deterministic grounding. Compare all fifteen architectural capabilities across software categories."
          />

          {/* Horizontally Scrollable Research Comparison Table */}
          <div className="rounded-3xl border border-[#3D3830]/14 bg-[#FDFBF7] shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#3D3830]/12 bg-[#F1ECE3]/85">
                    <th
                      scope="col"
                      className="py-4 pl-6 pr-4 font-research-mono text-[11px] font-medium uppercase tracking-[0.1em] text-[#665E53] w-[34%]"
                    >
                      Analytical Dimension
                    </th>
                    <th
                      scope="col"
                      className="py-4 px-4 font-research-display text-sm font-semibold text-[#5C5449] w-[22%]"
                    >
                      Conventional Calculators
                    </th>
                    <th
                      scope="col"
                      className="py-4 px-4 font-research-display text-sm font-semibold text-[#5C5449] w-[22%]"
                    >
                      Generic AI
                    </th>
                    <th
                      scope="col"
                      className="py-4 pl-4 pr-6 font-research-display text-sm font-semibold text-[#3D3830] bg-[#EAE3D7]/60 w-[22%]"
                    >
                      CosmicCouncil
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#3D3830]/10 font-research-mono tabular-nums">
                  {BENCHMARK_ROWS_15.map((row) => (
                    <tr
                      key={row.num}
                      className="hover:bg-[#FAF7F2]/80 transition-colors"
                    >
                      <td className="py-3.5 pl-6 pr-4">
                        <div className="flex items-center gap-3">
                          <span className="font-research-mono text-[11px] text-[#7A5E31] tabular-nums shrink-0">
                            {row.num}
                          </span>
                          <span className="font-research-body text-xs sm:text-sm font-medium text-[#3D3830]">
                            {row.dimension}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        {renderStatusCell(row.calculators)}
                      </td>
                      <td className="py-3.5 px-4">
                        {renderStatusCell(row.genericAi)}
                      </td>
                      <td className="py-3.5 pl-4 pr-6 bg-[#F1ECE3]/35">
                        {renderStatusCell(row.cosmicCouncil, true)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="border-t border-[#3D3830]/10 bg-[#FAF7F2] px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-5 text-[11px] font-research-body text-[#5C5449]">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#2D6A4F]" aria-hidden="true" />
                  Full Multi-System Engine
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MinusCircle className="h-3.5 w-3.5 text-[#665E53]" aria-hidden="true" />
                  Limited / Static Output
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <AlertCircle className="h-3.5 w-3.5 text-[#7A3E36]" aria-hidden="true" />
                  Unverified / Unanchored
                </span>
              </div>
              <EpistemicNote>
                Comparison benchmarks functional architecture across tool classes; astrological methods remain analytical frameworks rather than scientifically proven prediction engines.
              </EpistemicNote>
            </div>
          </div>
        </div>
      </section>

      {/* ==================================================================== */}
      {/* SECTION 23: TRANSPARENCY PRE-HEADER + LIVE PRICING SECTION (#pricing) */}
      {/* ==================================================================== */}
      <div className="border-t border-[#3D3830]/10 bg-[#FAF7F2] pt-16 sm:pt-20 pb-4">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-2.5 max-w-2xl">
              <p className="font-research-display text-[11px] sm:text-xs font-semibold uppercase tracking-[0.14em] text-[#725C3F]">
                MEMBERSHIP CAPACITY &amp; CREDIT TRANSPARENCY
              </p>
              <h2 className="font-research-display text-2xl sm:text-3xl font-semibold text-[#3D3830] tracking-[-0.02em]">
                Predictable Profile Capacity &amp; Credit Metering
              </h2>
              <p className="font-research-body text-sm sm:text-base text-[#5C5449] leading-relaxed">
                Save up to <span className="font-research-mono tabular-nums text-[#3D3830]">20</span> birth charts for free on every plan, then unlock any chart permanently with a <span className="font-research-mono tabular-nums text-[#3D3830]">$5.00</span> one-time activation. Paid consultations and usage-based services are charged separately from your wallet balance.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] px-4 py-3.5 font-research-mono tabular-nums shrink-0">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#665E53]">Personal</p>
                <p className="text-sm sm:text-base font-semibold text-[#3D3830]">20 Saved Charts</p>
                <p className="text-[11px] text-[#2D6A4F]">$5.00 / activation</p>
              </div>
              <div className="border-t sm:border-t-0 sm:border-l border-[#3D3830]/10 pt-2 sm:pt-0 sm:pl-4">
                <p className="text-[10px] uppercase tracking-wider text-[#665E53]">Professional</p>
                <p className="text-sm sm:text-base font-semibold text-[#3D3830]">20 Saved Charts</p>
                <p className="text-[11px] text-[#725C3F]">+$25.00 / mo</p>
              </div>
              <div className="border-t sm:border-t-0 sm:border-l border-[#3D3830]/10 pt-2 sm:pt-0 sm:pl-4">
                <p className="text-[10px] uppercase tracking-wider text-[#665E53]">Guru</p>
                <p className="text-sm sm:text-base font-semibold text-[#3D3830]">20 Saved Charts</p>
                <p className="text-[11px] text-[#725C3F]">+$80.00 / mo</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Verbatim Live Entitlement & Currency Pricing Component */}
      <PricingSection />

      {/* ==================================================================== */}
      {/* SECTION 24 & 25: FINAL CTA + EPISTEMIC INTEGRITY LEDGER (#final-cta) */}
      {/* ==================================================================== */}
      <section
        id="final-cta"
        className="scroll-mt-24 border-t border-[#3D3830]/10 bg-[#FAF7F2] py-20 lg:py-24"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
          <ObservatoryBannerShell tone="dark" className="p-7 sm:p-10 lg:p-12 space-y-10">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
              <div className="max-w-3xl space-y-4">
                <p className="font-research-display text-[11px] sm:text-xs font-semibold uppercase tracking-[0.14em] text-[#B8965A]">
                  ANALYTICAL OBSERVATORY WORKSPACE
                </p>
                <h2
                  className="font-research-display text-3xl sm:text-4xl lg:text-[2.65rem] font-semibold tracking-[-0.02em] leading-[1.12] text-[#F4EFE6]"
                  style={{ textWrap: 'balance' }}
                >
                  Discover the Intelligence Within Your Birth Chart
                </h2>
                <p className="font-research-body text-sm sm:text-base leading-relaxed text-[#C8C0B4]">
                  Explore your chart&apos;s potential, understand complex planetary relationships, investigate changing astrological influences and discover a more comprehensive way to engage with Vedic astrology.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                {onOpenIntakeModal ? (
                  <button
                    type="button"
                    onClick={onOpenIntakeModal}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#B8965A] px-5 py-3 text-sm font-semibold text-[#1F2229] hover:bg-[#C9A86C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Get Started Free</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : (
                  <Link
                    to="/app/login"
                    className="inline-flex items-center gap-2 rounded-lg bg-[#B8965A] px-5 py-3 text-sm font-semibold text-[#1F2229] hover:bg-[#C9A86C] transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Get Started Free</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                )}

                <Link
                  to="/app/home?preview=1"
                  className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/5 px-5 py-3 text-sm font-medium text-[#F4EFE6] hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Explore the Platform</span>
                </Link>
              </div>
            </div>

            {/* Epistemic Boundaries Ledger (§25 QA Reference) */}
            <div className="border-t border-white/12 pt-8 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-research-mono text-[#B8965A] uppercase tracking-[0.1em]">
                  <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Methodological Standards &amp; Epistemic Distinctions</span>
                </div>
                <span className="font-research-mono text-[11px] text-[#9F978B]">
                  8 Non-Collapsed Analytical Boundaries
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {EPISTEMIC_DISTINCTIONS_8.map((item) => (
                  <div
                    key={item.pair}
                    className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5 space-y-1.5"
                  >
                    <p className="font-research-mono text-[11px] font-medium text-[#F4EFE6] leading-snug">
                      {item.pair}
                    </p>
                    <p className="font-research-body text-xs text-[#9F978B] leading-relaxed">
                      {item.clarification}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </ObservatoryBannerShell>
        </div>
      </section>
    </>
  );
};

export default ComparisonAndCtaSections;
