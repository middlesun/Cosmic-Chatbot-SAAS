import React, { useMemo, useState } from 'react';
import { CheckCircle2, ShieldAlert, SlidersHorizontal, XCircle } from 'lucide-react';
import AnalyticalDataGrid, { BlockedCellValue, type AnalyticalGridColumn } from '../AnalyticalDataGrid';
import EpistemicBadgeInline from '../EpistemicBadgeInline';
import type {
  LabExperimentalModelsEvaluationClient,
  ZeroVsNullAuditClient,
} from '../intelligenceTypes';
import { SlidingSegmentedControl } from '../ui/SlidingSegmentedControl';
import { TactileSwitch } from '../ui/TactileSwitch';
import { LabExpTag } from './LabComparisonColumn';
import { LabOarDiagnosticPin } from './LabOarDiagnosticPin';

type AnyRec = Record<string, unknown>;

function asRec(val: unknown): AnyRec {
  return val && typeof val === 'object' && !Array.isArray(val) ? (val as AnyRec) : {};
}

function asArr<T = AnyRec>(val: unknown): T[] {
  return Array.isArray(val) ? (val as T[]) : [];
}

function hyb50Client(values: number[], weights: number[]): { a01: number; a02: number; hyb50: number } {
  const wSum = weights.reduce((a, b) => a + b, 0) || 1;
  let a01 = 0;
  let hasZero = false;
  let logSum = 0;
  for (let i = 0; i < values.length; i++) {
    const w = weights[i] / wSum;
    a01 += values[i] * w;
    if (weights[i] > 0 && values[i] <= 0) {
      hasZero = true;
    } else if (weights[i] > 0) {
      logSum += w * Math.log(values[i]);
    }
  }
  const a02 = hasZero ? 0 : Math.exp(logSum);
  return {
    a01,
    a02,
    hyb50: 0.5 * a01 + 0.5 * a02,
  };
}

const FAMILY_FILTERS = [
  { id: 'ALL', label: 'All Families' },
  { id: 'PHI', label: 'PHI (5D)' },
  { id: 'NCI', label: 'NCI (Nodes)' },
  { id: 'AHI', label: 'AHI (Lagna)' },
  { id: 'PAI_AUTH', label: 'PAI Auth' },
  { id: 'PAI_INF', label: 'PAI Inf' },
  { id: 'YSI', label: 'YSI (Yoga)' },
  { id: 'DSI', label: 'DSI (Dosha)' },
  { id: 'HOUSE_STRENGTH', label: 'House Strength' },
] as const;

const SANDBOX_PLANETS = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'] as const;

export const ExperimentalModelSandboxView: React.FC<{
  data: AnyRec;
  onInspectEntity: (entityRef: string) => void;
}> = ({ data, onInspectEntity }) => {
  const models = asArr(data.models);
  const evaluation = (data.modelsEvaluation ?? null) as LabExperimentalModelsEvaluationClient | null;
  const zeroVsNullAudits = asArr<ZeroVsNullAuditClient>(data.zeroVsNullAudits);

  const [familyFilter, setFamilyFilter] = useState<string>('ALL');

  // Interactive Sensitivity Sandbox Controls (Client-Side Probe over Live Vectors)
  const [selectedPlanet, setSelectedPlanet] = useState<string>('Jupiter');
  const [debilFloor, setDebilFloor] = useState<0 | 0.05>(0);
  const [phD01Weight, setPhD01Weight] = useState<number>(0.3);
  const [phD03Mode, setPhD03Mode] = useState<'baseline' | 'strict'>('baseline');
  const [ahiPreset, setAhiPreset] = useState<'A' | 'B'>('A');
  const [isolateAhD01, setIsolateAhD01] = useState<boolean>(false);
  const [houseScheme, setHouseScheme] = useState<'non_overlap' | 'comb_6040'>('non_overlap');

  const filteredModels = useMemo(() => {
    if (familyFilter === 'ALL') return models;
    return models.filter((m) => String(m.familyKey || '') === familyFilter);
  }, [familyFilter, models]);

  const planetEvalList = useMemo(() => {
    if (!evaluation?.phiByPlanet) return [];
    return Object.values(evaluation.phiByPlanet);
  }, [evaluation]);

  const activePhiEval = useMemo(() => {
    if (!evaluation?.phiByPlanet) return null;
    return evaluation.phiByPlanet[selectedPlanet] || Object.values(evaluation.phiByPlanet)[0] || null;
  }, [evaluation, selectedPlanet]);

  // Interactive PHI Probe Computation
  const phiProbeResult = useMemo(() => {
    if (!activePhiEval) return null;
    const d = activePhiEval.dimensions;
    const d1 = d['PH-D01'];
    const d2Base = d['PH-D02'];
    const d3Base = d['PH-D03'];
    const d4 = d['PH-D04'];
    const d5 = d['PH-D05'];
    if (d1 == null || d2Base == null || d3Base == null || d4 == null || d5 == null) {
      return { blocked: true as const, reason: activePhiEval.blockedReason };
    }
    const d2Probe = d2Base === 0 ? debilFloor : d2Base;
    const d3Probe =
      phD03Mode === 'strict'
        ? d3Base <= 0.25
          ? 0.1
          : d3Base <= 0.5
          ? 0.3
          : 0.75
        : d3Base;

    const rem = 1 - phD01Weight;
    const baseRem = 0.7;
    const weights = [
      phD01Weight,
      0.25 * (rem / baseRem),
      0.2 * (rem / baseRem),
      0.15 * (rem / baseRem),
      0.1 * (rem / baseRem),
    ];

    const baseline =
      activePhiEval.phiC3Hyb50 ??
      hyb50Client([d1, d2Base, d3Base, d4, d5], [0.3, 0.25, 0.2, 0.15, 0.1]).hyb50;
    const probed = hyb50Client([d1, d2Probe, d3Probe, d4, d5], weights);
    return {
      blocked: false as const,
      baseline,
      probed: probed.hyb50,
      a01: probed.a01,
      a02: probed.a02,
      delta: probed.hyb50 - baseline,
    };
  }, [activePhiEval, debilFloor, phD01Weight, phD03Mode]);

  // Interactive AHI Probe Computation
  const ahiProbeResult = useMemo(() => {
    const ahi = evaluation?.ahi;
    if (!ahi) return null;
    const c = ahi.coreInputs;
    if (
      c.ahD01SafetyMargin == null ||
      c.ahD02LagneshPhiA01 == null ||
      c.ahD03H1NonOverlap == null ||
      c.ahD04AlignPathways == null ||
      c.ahD05KendraTrikona == null
    ) {
      return { blocked: true as const, reason: ahi.blockedReason };
    }
    const reinf = 0.5 * c.ahD05KendraTrikona + 0.5 * (c.ahD08Resilience ?? 0);
    const coreWeights =
      ahiPreset === 'A' ? [0.25, 0.4, 0.2, 0.15] : [0.25, 0.35, 0.2, 0.2];
    const core = isolateAhD01
      ? hyb50Client(
          [c.ahD02LagneshPhiA01, c.ahD03H1NonOverlap, c.ahD04AlignPathways],
          [0.5333, 0.2667, 0.2]
        ).hyb50
      : hyb50Client(
          [c.ahD01SafetyMargin, c.ahD02LagneshPhiA01, c.ahD03H1NonOverlap, c.ahD04AlignPathways],
          coreWeights
        ).hyb50;
    const probed = 0.7 * core + 0.3 * reinf;
    const base = ahi.ahiPresetA ?? probed;
    return {
      blocked: false as const,
      baseline: base,
      probed,
      delta: probed - base,
    };
  }, [ahiPreset, evaluation, isolateAhD01]);

  const registerColumns: AnalyticalGridColumn<AnyRec>[] = [
    {
      key: 'modelId',
      label: 'Model Spec ID',
      sticky: true,
      sortValue: (m) => String(m.modelId || ''),
      render: (m) => (
        <div className="space-y-0.5">
          <span className="ci-num font-semibold text-[#5D3A58]">{String(m.modelId)}</span>
          <div className="flex items-center gap-1">
            <LabExpTag label={String(m.familyKey || 'EXP')} />
            {m.isRecommendedExperimental && (
              <span className="text-[9.5px] font-semibold text-[#5D3A58]">★ Primary Exp</span>
            )}
          </div>
        </div>
      ),
    },
    {
      key: 'formula',
      label: 'Formula & Aggregation',
      render: (m) => (
        <div className="max-w-xs space-y-0.5">
          <p className="font-medium text-[#3D3830]">{String(m.label || m.modelId)}</p>
          <p className="ci-num text-[10px] text-[#5C5449] break-words">
            {String(m.formulaSummary || '')}
          </p>
        </div>
      ),
    },
    {
      key: 'chris4',
      label: 'Chris 4 Reference Observed',
      render: (m) => (
        <span className="text-[11px] text-[#5C5449] block max-w-xs">
          {String(m.chris4ObservedSummary || '—')}
        </span>
      ),
    },
    {
      key: 'oars',
      label: 'Linked OARs',
      render: (m) => {
        const oars = asArr<string>(m.linkedRefinementIssueIds);
        return (
          <div className="flex flex-wrap gap-1">
            {oars.length === 0 ? (
              <span className="text-[10px] text-[#8B8275]">None</span>
            ) : (
              oars.map((id) => (
                <LabOarDiagnosticPin key={id} oarId={id} onInspectOar={onInspectEntity} compact />
              ))
            )}
          </div>
        );
      },
    },
  ];

  const phiColumns: AnalyticalGridColumn<LabExperimentalModelsEvaluationClient['phiByPlanet'][string]>[] = [
    {
      key: 'planet',
      label: 'Graha',
      sticky: true,
      sortValue: (r) => r.planet,
      render: (r) => <span className="font-medium text-[#3D3830]">{r.planet}</span>,
    },
    {
      key: 'canonical',
      label: 'Canonical PHI',
      align: 'right',
      render: () => (
        <span className="ci-num text-[10px] text-[#8B8275]">null (locked)</span>
      ),
    },
    {
      key: 'phiC3',
      label: 'EXP PHI_C3_HYB50',
      align: 'right',
      numeric: true,
      sortValue: (r) => r.phiC3Hyb50,
      render: (r) =>
        r.phiC3Hyb50 != null ? (
          <span className="ci-num tabular-nums text-[#5D3A58] font-medium">
            {r.phiC3Hyb50.toFixed(4)}
          </span>
        ) : (
          <BlockedCellValue label="null (No Shadbala)" />
        ),
    },
    {
      key: 'phiC5',
      label: 'EXP PHI_C5_FLRHYB (0.05)',
      align: 'right',
      numeric: true,
      sortValue: (r) => r.phiC5FlrHyb,
      render: (r) =>
        r.phiC5FlrHyb != null ? (
          <span className="ci-num tabular-nums text-[#5D3A58]">
            {r.phiC5FlrHyb.toFixed(4)}
            {r.floorDelta != null && r.floorDelta !== 0 ? ` (+${r.floorDelta.toFixed(4)})` : ''}
          </span>
        ) : (
          <BlockedCellValue label="null" />
        ),
    },
    {
      key: 'dims',
      label: '5D Inputs (D1..D5)',
      render: (r) => (
        <span className="ci-num tabular-nums text-[10px] text-[#5C5449]">
          {[
            r.dimensions['PH-D01'],
            r.dimensions['PH-D02'],
            r.dimensions['PH-D03'],
            r.dimensions['PH-D04'],
            r.dimensions['PH-D05'],
          ]
            .map((x) => (x != null ? x.toFixed(2) : '∅'))
            .join(' · ')}
        </span>
      ),
    },
    {
      key: 'pai',
      label: 'EXP PAI (Auth / Inf)',
      align: 'right',
      numeric: true,
      render: (r) => {
        const pai = evaluation?.paiBySubject?.[r.planet];
        return (
          <span className="ci-num tabular-nums text-[11px] text-[#5D3A58]">
            {pai?.paiAuthA01 != null ? pai.paiAuthA01.toFixed(4) : '∅'} /{' '}
            {pai?.paiInfA02 != null ? pai.paiInfA02.toFixed(4) : '∅'}
          </span>
        );
      },
    },
  ];

  const houseRows = evaluation?.houses ?? [];
  const houseColumns: AnalyticalGridColumn<LabExperimentalModelsEvaluationClient['houses'][number]>[] = [
    {
      key: 'house',
      label: 'Bhava',
      sticky: true,
      sortValue: (h) => h.houseNumber,
      render: (h) => (
        <span className="ci-num font-semibold text-[#8B6D34]">
          H{h.houseNumber} ({h.lordPlanet || '—'})
        </span>
      ),
    },
    {
      key: 'canonical',
      label: 'Canonical House',
      align: 'right',
      render: () => <span className="ci-num text-[10px] text-[#8B8275]">null</span>,
    },
    {
      key: 'sav',
      label: 'SAV',
      align: 'right',
      numeric: true,
      sortValue: (h) => h.savBindus,
      render: (h) => (h.savBindus != null ? `${h.savBindus} pt` : <BlockedCellValue />),
    },
    {
      key: 'bb',
      label: 'Bhavabala',
      align: 'right',
      numeric: true,
      sortValue: (h) => h.bhavabalaVirupas,
      render: (h) =>
        h.bhavabalaVirupas != null ? `${Math.round(h.bhavabalaVirupas)} v` : <BlockedCellValue label="null" />,
    },
    {
      key: 'hsPrimary',
      label: houseScheme === 'non_overlap' ? 'EXP HS_NON_OVERLAP (35/25/40)' : 'EXP HS_COMB_6040',
      align: 'right',
      numeric: true,
      sortValue: (h) => (houseScheme === 'non_overlap' ? h.hsNonOverlap352540 : h.hsComb6040),
      render: (h) => {
        const val = houseScheme === 'non_overlap' ? h.hsNonOverlap352540 : h.hsComb6040;
        return val != null ? (
          <span className="ci-num tabular-nums text-[#5D3A58] font-medium">{val.toFixed(4)}</span>
        ) : (
          <BlockedCellValue label="null" />
        );
      },
    },
    {
      key: 'delta',
      label: '60/40 − 35/25/40 Δ',
      align: 'right',
      numeric: true,
      sortValue: (h) => h.delta6040MinusNonOverlap,
      render: (h) =>
        h.delta6040MinusNonOverlap != null ? (
          <span className="ci-num tabular-nums text-[11px] text-[#5D3A58]">
            {h.delta6040MinusNonOverlap >= 0 ? '+' : ''}
            {h.delta6040MinusNonOverlap.toFixed(4)}
          </span>
        ) : (
          <span className="text-[10px] text-[#8B8275]">—</span>
        ),
    },
  ];

  return (
    <div className="ci-cq min-w-0 space-y-6">
      {/* Quarantined Admin Laboratory Header Banner */}
      <div className="rounded-3xl border border-dashed border-[#5D3A58]/60 bg-[#F6EEF4] ci-cq-card-pad ci-cq-split-header text-xs text-[#5D3A58]">
        <div className="ci-cq-split-header-main space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <LabExpTag label="EXP SANDBOX" />
            <span className="font-semibold uppercase tracking-wider text-[11px]">
              Admin-Only Experimental Mathematical Model Sandbox ({String(data.registerVersion || 'DEV08-A')})
            </span>
          </div>
          <p className="text-[#5D3A58]/90 leading-relaxed max-w-3xl">
            Evaluates all 9 candidate scalar models from the DEV08-A quarantine register alongside live chart vectors.
            Every canonical consumer composite remains strictly locked (<code className="ci-num">canonicalComposite* = null</code>,{' '}
            <code className="ci-num">compositeAuthorized = false</code>,{' '}
            <code className="ci-num">empiricalStatus = not_validated</code>).
          </p>
        </div>
        <div className="ci-cq-split-header-actions shrink-0">
          <EpistemicBadgeInline category="experimental" labelOverride="EXP · NOT VALIDATED" />
        </div>
      </div>

      {/* 1. Interactive Deterministic Sensitivity Simulator */}
      <section className="rounded-3xl border border-dashed border-[#5D3A58]/45 bg-[#FDFBF7] ci-cq-card-pad space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3D3830]/10 pb-3">
          <div className="flex items-center gap-2 min-w-0">
            <SlidersHorizontal className="h-4 w-4 text-[#5D3A58] shrink-0" />
            <h3 className="ci-display ci-cq-title-xl font-medium text-[#3D3830]">
              Interactive Weight &amp; Parameter Sensitivity Simulator
            </h3>
          </div>
          <LabExpTag label="LIVE VECTOR PROBE" />
        </div>

        <div className="ci-cq-grid-2 gap-5">
          {/* PHI 5D Probe */}
          <div className="rounded-2xl border border-[#3D3830]/[0.12] bg-[#FAF7F2] p-4 space-y-3.5 text-xs min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
              <span className="font-semibold text-[#3D3830]">PHI_C3_HYB50 vs PHI_C5_FLRHYB Probe</span>
              <SlidingSegmentedControl
                items={SANDBOX_PLANETS.map((pl) => ({ id: pl, label: pl.slice(0, 3) }))}
                activeId={selectedPlanet}
                onChange={setSelectedPlanet}
                size="sm"
                variant="oat-bar"
                layout="scroll"
                shape="pill"
                ariaLabel="Select planet for PHI sensitivity probe"
                className="max-w-full"
              />
            </div>

            <div className="space-y-2.5">
              <div>
                <div className="flex items-center justify-between text-[11px] text-[#5C5449] mb-1">
                  <span>PH-D01 Intrinsic Weight (Baseline 0.30 vs Alt 0.25)</span>
                  <span className="ci-num tabular-nums font-semibold text-[#5D3A58]">
                    {phD01Weight.toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  min={0.15}
                  max={0.45}
                  step={0.05}
                  value={phD01Weight}
                  onChange={(e) => setPhD01Weight(Number(e.target.value))}
                  aria-label="PH-D01 Weight"
                  className="w-full accent-[#5D3A58] cursor-pointer"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="text-[11px] text-[#5C5449]">OAR-02 Debilitation Floor:</span>
                <SlidingSegmentedControl
                  items={[
                    { id: '0', label: '0.00 (C3)' },
                    { id: '0.05', label: '0.05 (C5)' },
                  ]}
                  activeId={String(debilFloor)}
                  onChange={(id) => setDebilFloor(id === '0.05' ? 0.05 : 0)}
                  size="sm"
                  variant="oat-bar"
                  layout="scroll"
                  shape="pill"
                  ariaLabel="OAR-02 debilitation floor"
                  className="max-w-full"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] text-[#5C5449]">OAR-03 PH-D03 Combustion Heuristic:</span>
                <SlidingSegmentedControl
                  items={[
                    { id: 'baseline', label: '0.90/0.45/0.20' },
                    { id: 'strict', label: '0.75/0.30/0.10' },
                  ]}
                  activeId={phD03Mode}
                  onChange={(id) => setPhD03Mode(id as 'baseline' | 'strict')}
                  size="sm"
                  variant="oat-bar"
                  layout="scroll"
                  shape="pill"
                  ariaLabel="OAR-03 combustion heuristic"
                  className="max-w-full"
                />
              </div>
            </div>

            <div className="rounded-xl border border-dashed border-[#5D3A58]/40 bg-[#F6EEF4] p-3 ci-num tabular-nums text-[11px] text-[#5D3A58]">
              {!phiProbeResult || phiProbeResult.blocked ? (
                <p>
                  {selectedPlanet}: Canonical = null · EXP = ∅ blocked ({phiProbeResult?.reason || 'Missing PH-D01 Shadbala'})
                </p>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    {selectedPlanet} Probe: <strong>{phiProbeResult.probed.toFixed(4)}</strong>{' '}
                    <span className="opacity-75">(Base {phiProbeResult.baseline.toFixed(4)})</span>
                  </span>
                  <span>
                    Δ = {phiProbeResult.delta >= 0 ? '+' : ''}
                    {phiProbeResult.delta.toFixed(4)} · Canonical: null
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* AHI & House Strength Probes */}
          <div className="rounded-2xl border border-[#3D3830]/[0.12] bg-[#FAF7F2] p-4 space-y-3.5 text-xs">
            <span className="font-semibold text-[#3D3830] block">
              AHI_HIER_CHYB_7030 (OAR-04 / OAR-09) &amp; House Strength (OAR-08)
            </span>

            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] text-[#5C5449]">OAR-09 Core Weight Preset:</span>
                <SlidingSegmentedControl
                  items={[
                    { id: 'A', label: '[0.25, 0.40, 0.20, 0.15]' },
                    { id: 'B', label: '[0.25, 0.35, 0.20, 0.20]' },
                  ]}
                  activeId={ahiPreset}
                  onChange={(id) => setAhiPreset(id as 'A' | 'B')}
                  size="sm"
                  variant="oat-bar"
                  layout="scroll"
                  shape="pill"
                  ariaLabel="OAR-09 core weight preset"
                  className="max-w-full"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] text-[#5C5449]">OAR-04 Isolate AH-D01 Boundary Safety:</span>
                <TactileSwitch
                  checked={isolateAhD01}
                  onChange={setIsolateAhD01}
                  variant="lab-plum"
                  size="sm"
                  label={isolateAhD01 ? 'AH-D01 Isolated' : 'AH-D01 Included'}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] text-[#5C5449]">OAR-08 House Table Formula:</span>
                <SlidingSegmentedControl
                  items={[
                    { id: 'non_overlap', label: '35 / 25 / 40 (Primary)' },
                    { id: 'comb_6040', label: '60 / 40 (Overlap)' },
                  ]}
                  activeId={houseScheme}
                  onChange={(id) => setHouseScheme(id as 'non_overlap' | 'comb_6040')}
                  size="sm"
                  variant="oat-bar"
                  layout="scroll"
                  shape="pill"
                  ariaLabel="OAR-08 house strength formula"
                  className="max-w-full"
                />
              </div>
            </div>

            <div className="rounded-xl border border-dashed border-[#5D3A58]/40 bg-[#F6EEF4] p-3 ci-num tabular-nums text-[11px] text-[#5D3A58]">
              {!ahiProbeResult || ahiProbeResult.blocked ? (
                <p>
                  AHI Probe: Canonical = null · EXP = ∅ blocked ({ahiProbeResult?.reason || 'Missing Lagnesh Shadbala'})
                </p>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    AHI Probe: <strong>{ahiProbeResult.probed.toFixed(4)}</strong>{' '}
                    <span className="opacity-75">(Preset A {ahiProbeResult.baseline.toFixed(4)})</span>
                  </span>
                  <span>
                    Δ = {ahiProbeResult.delta >= 0 ? '+' : ''}
                    {ahiProbeResult.delta.toFixed(4)} · Canonical: null
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Live Chart Evaluation Matrix (PHI / NCI / PAI) */}
      {planetEvalList.length > 0 && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="ci-display text-2xl font-medium text-[#3D3830]">
              Live Chart Planetary &amp; Nodal Sandbox Evaluations
            </h3>
            <LabExpTag label="PHI + PAI + NCI" />
          </div>
          <AnalyticalDataGrid
            rows={planetEvalList}
            columns={phiColumns}
            getRowKey={(r) => r.entityRef}
            onRowClick={(r) => onInspectEntity(r.entityRef)}
            caption="Experimental PHI_C3_HYB50, PHI_C5_FLRHYB, and PAI Auth/Inf side-by-side with Canonical: null."
          />
          {evaluation?.nciNodes && evaluation.nciNodes.length > 0 && (
            <div className="ci-cq-grid-2 gap-3.5 text-xs">
              {evaluation.nciNodes.map((n) => (
                <div
                  key={n.node}
                  onClick={() => onInspectEntity(n.entityRef)}
                  className="rounded-2xl border border-dashed border-[#5D3A58]/45 bg-[#F6EEF4]/60 p-4 ci-cq-row-stack cursor-pointer hover:border-[#5D3A58]"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-[#3D3830]">{n.node}</span>
                      <LabExpTag label="NCI_A08_VECTOR_ONLY" />
                    </div>
                    <p className="text-[11px] text-[#5C5449]">
                      7D Nodal Vector preserved · Convention: {n.nodeConvention} · Shadbala Fabricated: false
                    </p>
                  </div>
                  <span className="ci-num text-[11px] font-medium text-[#5D3A58] shrink-0">
                    Canonical: null
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* 3. Live House Strength Evaluation Matrix */}
      {houseRows.length > 0 && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="ci-display text-2xl font-medium text-[#3D3830]">
              Live Chart House Strength Sandbox (HS_NON_OVERLAP_35_25_40 vs HS_COMB_6040)
            </h3>
            {evaluation?.houseParetoGroupIds?.[0] && (
              <span className="ci-num tabular-nums text-[11px] font-medium text-[#5D3A58]">
                Q07 Pareto Top: [{evaluation.houseParetoGroupIds[0].join(', ')}]
              </span>
            )}
          </div>
          <AnalyticalDataGrid
            rows={houseRows}
            columns={houseColumns}
            getRowKey={(h) => h.entityRef}
            onRowClick={(h) => onInspectEntity(h.entityRef)}
            caption="Switch between 35/25/40 Non-Overlap and 60/40 Overlap in the simulator above to compare rankings."
          />
        </section>
      )}

      {/* 4. YSI & DSI Summary Cards */}
      {evaluation && (evaluation.ysiByConfig.length > 0 || evaluation.dsiByConfig.length > 0) && (
        <section className="ci-cq-grid-2 gap-4 text-xs">
          <div className="rounded-3xl border border-[#3D3830]/[0.12] bg-[#FDFBF7] ci-cq-card-pad space-y-3 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <h4 className="ci-display text-xl font-medium text-[#3D3830]">
                YSI_GATED_HYB50 Evaluations ({evaluation.ysiByConfig.length})
              </h4>
              <LabExpTag label="YSI" />
            </div>
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {evaluation.ysiByConfig.slice(0, 12).map((y) => (
                <div
                  key={y.configurationId}
                  onClick={() => onInspectEntity(y.entityRef)}
                  className="rounded-xl border border-dashed border-[#5D3A58]/35 bg-[#F6EEF4]/50 p-2.5 flex items-center justify-between gap-2 cursor-pointer hover:border-[#5D3A58]"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-[#3D3830] truncate">{y.name}</p>
                    <p className="text-[10px] text-[#5C5449] truncate">
                      {y.blockedReason || `YS-D02=${y.dimensions.ysD02RawRatio ?? '∅'} · YS-D07=${y.dimensions.ysD07Distinct ?? 'null'}`}
                    </p>
                  </div>
                  <span className="ci-num tabular-nums text-[11px] font-semibold text-[#5D3A58] shrink-0">
                    {y.ysiGatedHyb50 != null ? y.ysiGatedHyb50.toFixed(4) : '∅ null'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-[#3D3830]/[0.12] bg-[#FDFBF7] ci-cq-card-pad space-y-3 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <h4 className="ci-display text-xl font-medium text-[#3D3830]">
                DSI_A06_BOUNDED Evaluations ({evaluation.dsiByConfig.length})
              </h4>
              <LabExpTag label="DSI" />
            </div>
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {evaluation.dsiByConfig.length === 0 ? (
                <p className="text-[#8B8275] py-4">No Dosha configurations evaluated on this chart.</p>
              ) : (
                evaluation.dsiByConfig.map((d) => (
                  <div
                    key={d.configurationId}
                    onClick={() => onInspectEntity(d.entityRef)}
                    className="rounded-xl border border-dashed border-[#5D3A58]/35 bg-[#F6EEF4]/50 p-2.5 flex items-center justify-between gap-2 cursor-pointer hover:border-[#5D3A58]"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-[#3D3830] truncate">{d.name}</p>
                      <p className="text-[10px] text-[#5C5449] truncate">
                        Status: {d.residualStatus} · Orig={d.origNorm ?? 'null'} · Probe(m=0.40)={d.residualNormPartialProbeM40 ?? 'null'}
                      </p>
                    </div>
                    <span className="ci-num tabular-nums text-[11px] font-semibold text-[#5D3A58] shrink-0">
                      Res: {d.residualNormM0 != null ? d.residualNormM0.toFixed(4) : '∅ null'}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>
      )}

      {/* 5. Zero-vs-Null Audits Verification */}
      {zeroVsNullAudits.length > 0 && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="ci-display text-2xl font-medium text-[#3D3830]">
              Zero-vs-Null Fail-Closed Contract Audits ({zeroVsNullAudits.length})
            </h3>
            <LabExpTag label="AUDIT SUITE" />
          </div>
          <div className="ci-cq-grid-2 gap-3.5 text-xs">
            {zeroVsNullAudits.map((audit) => (
              <div
                key={audit.auditId}
                className="rounded-2xl border border-[#3D3830]/[0.12] bg-[#FDFBF7] p-4 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-0.5 min-w-0">
                    <span className="ci-num text-[10px] font-medium text-[#5D3A58]">
                      {audit.auditId} · {audit.family}
                    </span>
                    <h4 className="font-medium text-[#3D3830]">{audit.title}</h4>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap shrink-0 ${
                      audit.distinctionVerified
                        ? 'bg-[#2D6A4F]/10 text-[#2D6A4F]'
                        : 'bg-[#9E4438]/10 text-[#9E4438]'
                    }`}
                  >
                    {audit.distinctionVerified ? (
                      <CheckCircle2 className="h-3 w-3" />
                    ) : (
                      <XCircle className="h-3 w-3" />
                    )}
                    <span>{audit.distinctionVerified ? 'Verified' : 'Flagged'}</span>
                  </span>
                </div>
                <p className="text-[11px] text-[#5C5449]">
                  <strong>Measured 0.0:</strong> {audit.zeroBehaviorExpected}
                </p>
                <p className="text-[11px] text-[#5C5449]">
                  <strong>Missing null:</strong> {audit.nullBehaviorExpected}
                </p>
                <p className="text-[10.5px] text-[#5D3A58] bg-[#F6EEF4] rounded-lg px-2.5 py-1.5">
                  {audit.notes}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 6. Full DEV08-A Experimental Register Table */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="ci-display ci-cq-title-xl font-medium text-[#3D3830]">
            DEV08-A Experimental Mathematical Model Register ({filteredModels.length})
          </h3>
          <div className="max-w-full min-w-0">
            <SlidingSegmentedControl
              items={FAMILY_FILTERS.map((f) => ({ id: f.id, label: f.label }))}
              activeId={familyFilter}
              onChange={setFamilyFilter}
              size="sm"
              variant="oat-bar"
              layout="scroll"
              shape="pill"
              ariaLabel="Filter DEV08-A register by model family"
              className="max-w-full"
            />
          </div>
        </div>

        <AnalyticalDataGrid
          rows={filteredModels}
          columns={registerColumns}
          getRowKey={(m, idx) => String(m.modelId || idx)}
          caption="All 9 quarantined models remain empiricalStatus: not_validated and compositeAuthorized: false."
        />
      </section>

      {/* Footnote */}
      <div className="rounded-2xl border border-[#B8965A]/25 bg-[#F7F0E2]/70 p-3.5 flex items-start gap-2 text-[11px] text-[#5C5449]">
        <ShieldAlert className="h-4 w-4 text-[#B8965A] shrink-0 mt-0.5" />
        <span>
          <strong>Quarantine Guarantee:</strong> This Sandbox performs zero LLM calls and zero paid provider fetches. No experimental composite scalar is ever written into standard consumer endpoints or saved user summaries.
        </span>
      </div>
    </div>
  );
};

export default ExperimentalModelSandboxView;
