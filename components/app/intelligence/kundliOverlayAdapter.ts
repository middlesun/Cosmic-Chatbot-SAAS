import type { CompiledChartJson, DailyTransitsPayload } from '../ChartViewer';
import type {
  KundliHouseOverlay,
  KundliOverlayArc,
  KundliOverlayConfig,
  KundliOverlayTone,
  KundliPlacementInput,
  KundliPlanetMeta,
  KundliPlanetOverlay,
  KundliTransitToken,
} from '../KundliChartCanvas';
import { KUNDLI_PLANET_CODE } from '../KundliChartCanvas';
import { resolveCompleteVargas, VEDIC_SIGNS, VEDIC_SIGNS_SHORT } from '../../../lib/chartMetaAndVarga';
import type {
  ChartIntelligenceHouseFrame,
  ChartIntelligenceSliceKey,
  IntelligenceSliceResponse,
} from './intelligenceTypes';
import { asArr, asNum, asRec } from './views/sharedHelpers';

export type KundliAnalyticalLensId =
  | 'standard'
  | 'planetary-health'
  | 'planetary-capacity'
  | 'planetary-authority'
  | 'house-strength'
  | 'lordship-kendra'
  | 'aspects'
  | 'dispositors'
  | 'yogas-doshas'
  | 'divisional-reinforcement'
  | 'timing-transit';

export interface KundliLensDef {
  id: KundliAnalyticalLensId;
  shortLabel: string;
  label: string;
  requiredSlices: ChartIntelligenceSliceKey[];
  questionCaption: string;
  jyotishTerms: string;
  supportsFrameSwitch: boolean;
}

export const KUNDLI_LENS_CATALOG: readonly KundliLensDef[] = [
  {
    id: 'standard',
    shortLabel: 'Standard',
    label: 'Standard Natal Kundli',
    requiredSlices: ['planets', 'houses'],
    questionCaption: 'Where do the nine Grahas reside across houses and signs in the active reference frame?',
    jyotishTerms: 'D1 Lagna · Rashi · Active House Frame',
    supportsFrameSwitch: true,
  },
  {
    id: 'planetary-health',
    shortLabel: 'Health 5D',
    label: 'Planetary Health & Nodal Axis',
    requiredSlices: ['planets'],
    questionCaption: 'How do supporting vs. constraining channels distribute across the 5D planetary vectors without score collapse?',
    jyotishTerms: 'PH-D01..D05 · Nodal 7D Isolation',
    supportsFrameSwitch: true,
  },
  {
    id: 'planetary-capacity',
    shortLabel: 'Capacity',
    label: 'Planetary Capacity (Shadbala)',
    requiredSlices: ['planets'],
    questionCaption: 'Which classical Grahas clear BPHS Shadbala strength thresholds, while Rahu & Ketu remain truthfully N/A?',
    jyotishTerms: 'Shadbala Uncapped BPHS Ratio · Rupas',
    supportsFrameSwitch: true,
  },
  {
    id: 'planetary-authority',
    shortLabel: 'Authority',
    label: 'Dignity & Essential Condition',
    requiredSlices: ['planets'],
    questionCaption: 'Where do Exaltation, Swakshetra, Debilitation, Combustion, Retrogression, Vargottama, and Yogakaraka cluster?',
    jyotishTerms: 'Uchcha · Swakshetra · Neecha · Asta · Vargottama',
    supportsFrameSwitch: true,
  },
  {
    id: 'house-strength',
    shortLabel: 'Houses SAV',
    label: 'House Strength & SAV Bindus',
    requiredSlices: ['houses'],
    questionCaption: 'Which houses hold high Sarvashtakavarga bindu reserves and Bhavabala support versus tight bandwidth?',
    jyotishTerms: 'Sarvashtakavarga (SAV) · Bhavabala · Bhavesha',
    supportsFrameSwitch: true,
  },
  {
    id: 'lordship-kendra',
    shortLabel: 'Lordship',
    label: 'Lordship & Kendra / Trikona',
    requiredSlices: ['houses', 'planets'],
    questionCaption: 'How do Angular (Kendra) and Trinal (Trikona) anchors link to their Bhavesha house-lord placements?',
    jyotishTerms: 'Kendra (1,4,7,10) · Trikona (1,5,9) · Bhavesha Flow',
    supportsFrameSwitch: true,
  },
  {
    id: 'aspects',
    shortLabel: 'Aspects',
    label: 'Graha Drishti Sightlines',
    requiredSlices: ['planets'],
    questionCaption: 'Which houses and planets receive 7th opposition and special Parashari Drishti (Mars 4/8, Jupiter 5/9, Saturn 3/10)?',
    jyotishTerms: 'Parashari Graha Drishti · Vishesha Drishti',
    supportsFrameSwitch: true,
  },
  {
    id: 'dispositors',
    shortLabel: 'Dispositors',
    label: 'Dispositor Chains & Exchanges',
    requiredSlices: ['dispositors', 'planets'],
    questionCaption: 'How does sign-lord dispositor flow route into self-disposited sinks, mutual exchanges, or closed cycles?',
    jyotishTerms: 'Rashi Adhipati · Parivartana · Tarjan Basin',
    supportsFrameSwitch: true,
  },
  {
    id: 'yogas-doshas',
    shortLabel: 'Yogas/Doshas',
    label: 'Yoga & Dosha Spotlight',
    requiredSlices: ['yogas_doshas', 'planets'],
    questionCaption: 'Which Grahas and houses participate in verified Yogas and Doshas evaluated under three-valued logic?',
    jyotishTerms: 'Three-Valued Qualification · Non-Subtraction',
    supportsFrameSwitch: true,
  },
  {
    id: 'divisional-reinforcement',
    shortLabel: 'D1 ↔ D9/D10',
    label: 'Divisional Reinforcement',
    requiredSlices: ['vargas', 'planets'],
    questionCaption: 'How do Navamsa (D9) and Dashamsa (D10) confirm natal promise through Vargottama stability or Pushkara Navamsha?',
    jyotishTerms: 'Vargottama · Pushkara Navamsha · Harmonic Pair',
    supportsFrameSwitch: false,
  },
  {
    id: 'timing-transit',
    shortLabel: 'Dasha & Sky',
    label: 'Active Periods & Gochar Transits',
    requiredSlices: ['temporal', 'planets'],
    questionCaption: 'Which natal houses and lords are currently highlighted by Mahadasha / Antardasha / Pratyantardasha and sky transits?',
    jyotishTerms: 'Vimshottari MD/AD/PD · Gochar · BAV/SAV Binding',
    supportsFrameSwitch: true,
  },
];

export interface KundliLegendEntry {
  label: string;
  tone: KundliOverlayTone;
  swatchKind: 'dot' | 'fill' | 'arc' | 'tag';
}

export interface KundliYogaDoshaOption {
  id: string;
  entityRef: string;
  name: string;
  kind: 'yoga' | 'dosha';
  qualificationState: string;
  strictViewQualificationState: string;
  participants: Array<{
    subject: string;
    role: string;
    note: string;
  }>;
  summary: string;
}

export interface KundliFrameShiftSummary {
  planet: string;
  d1House: number;
  activeHouse: number;
  frameLabel: string;
}

export interface KundliPlanetInspectorDetail {
  planet: string;
  entityRef: string;
  sign: string;
  d1House: number | null;
  activeHouse: number | null;
  dms: string;
  nakshatra: string;
  facts: Array<{ label: string; value: string; tone?: KundliOverlayTone }>;
  note?: string;
}

export interface KundliHouseInspectorDetail {
  houseNumber: number;
  entityRef: string;
  signName: string;
  bhaveshaSubject: string | null;
  bhaveshaPlacedInHouse: number | null;
  facts: Array<{ label: string; value: string; tone?: KundliOverlayTone }>;
  occupants: string[];
  note?: string;
}

export interface KundliPairedDivisionalChart {
  code: 'D9' | 'D10';
  title: string;
  subtitle: string;
  centerTitle: string;
  centerSub: string;
  ascendantSignIndex: number;
  placements: KundliPlacementInput[];
  overlay: KundliOverlayConfig;
}

export interface KundliOverlayAdapterResult {
  lens: KundliLensDef;
  ascendantSignIndex: number;
  d1Placements: KundliPlacementInput[];
  natalPlanets: KundliPlanetMeta[];
  overlay: KundliOverlayConfig;
  pairedDivisional: KundliPairedDivisionalChart | null;
  legend: KundliLegendEntry[];
  summaryNote: string;
  partialDataWarning: string | null;
  frameShifts: KundliFrameShiftSummary[];
  yogaDoshaOptions: KundliYogaDoshaOption[];
  resolvedYogaDoshaId: string | null;
  resolvedFocusedPlanet: string | null;
  planetDetails: Record<string, KundliPlanetInspectorDetail>;
  houseDetails: Record<number, KundliHouseInspectorDetail>;
  focusCandidates: string[];
}

export interface BuildKundliOverlayParams {
  lensId: KundliAnalyticalLensId;
  chartJson: CompiledChartJson | null;
  houseFrame: ChartIntelligenceHouseFrame;
  slices: Partial<Record<ChartIntelligenceSliceKey, IntelligenceSliceResponse | null>>;
  dailyTransits?: DailyTransitsPayload | null;
  selectedPlanet?: string | null;
  hoveredPlanet?: string | null;
  selectedHouse?: number | null;
  hoveredHouse?: number | null;
  selectedYogaDoshaId?: string | null;
  pairedDivision?: 'D9' | 'D10';
  showTransits?: boolean;
  showD9InYogaDosha?: boolean;
}

const NINE_GRAHAS = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
  'Rahu',
  'Ketu',
] as const;

function normSignIndex(signName?: string | null, fallback = 0): number {
  if (!signName) return fallback;
  const idx = VEDIC_SIGNS.findIndex((s) => s.toLowerCase() === signName.trim().toLowerCase());
  return idx >= 0 ? idx : fallback;
}

function extractLordName(raw: unknown): string | null {
  if (!raw) return null;
  if (typeof raw === 'string') {
    const clean = raw.replace(/^planet:/i, '').trim();
    return clean || null;
  }
  const rec = asRec(raw);
  if (!rec) return null;
  const candidate = rec.lord ?? rec.planet ?? rec.subject ?? rec.name;
  return typeof candidate === 'string' && candidate.trim()
    ? candidate.replace(/^planet:/i, '').trim()
    : null;
}

function abbreviateDignity(raw?: string | null): { badge: string; tone: KundliOverlayTone } | null {
  if (!raw) return null;
  const low = raw.toLowerCase();
  if (low.includes('exalt') || low.includes('uchcha')) return { badge: 'Ex', tone: 'support' };
  if (low.includes('mool')) return { badge: 'Mt', tone: 'support' };
  if (low.includes('own') || low.includes('swakshetra')) return { badge: 'Own', tone: 'support' };
  if (low.includes('debil') || low.includes('neecha')) return { badge: 'Deb', tone: 'friction' };
  if (low.includes('great friend') || low.includes('adhi mitra')) return { badge: 'Fr+', tone: 'support' };
  if (low.includes('friend') || low.includes('mitra')) return { badge: 'Fr', tone: 'neutral' };
  if (low.includes('enemy') || low.includes('shatru')) return { badge: 'En', tone: 'friction' };
  if (low.includes('neutral') || low.includes('sama')) return { badge: 'Neu', tone: 'neutral' };
  return null;
}

function formatFrameTitle(frame: ChartIntelligenceHouseFrame): string {
  if (frame === 'sripati') return 'Sripati Bhava';
  if (frame === 'placidus') return 'KP Placidus';
  return 'Whole-Sign Rashi';
}

// Compute Parashari whole-sign house from ascendant + signIndex
function houseFromSign(signIndex: number, ascSignIndex: number): number {
  return ((signIndex - ascSignIndex + 12) % 12) + 1;
}

export function buildKundliOverlayForLens(
  params: BuildKundliOverlayParams
): KundliOverlayAdapterResult {
  const {
    lensId,
    chartJson,
    houseFrame,
    slices,
    dailyTransits,
    selectedPlanet,
    hoveredPlanet,
    selectedHouse,
    selectedYogaDoshaId,
    pairedDivision = 'D9',
    showTransits = true,
    showD9InYogaDosha = false,
  } = params;

  const lens =
    KUNDLI_LENS_CATALOG.find((l) => l.id === lensId) || KUNDLI_LENS_CATALOG[0];

  const planetsSliceData = asRec(slices.planets?.data);
  const housesSliceData = asRec(slices.houses?.data);
  const dispositorsSliceData = asRec(slices.dispositors?.data);
  const yogasDoshasSliceData = asRec(slices.yogas_doshas?.data);
  const vargasSliceData = asRec(slices.vargas?.data);
  const temporalSliceData = asRec(slices.temporal?.data);

  const classicalList = asArr(planetsSliceData?.classicalPlanets).map((r) => asRec(r)!).filter(Boolean);
  const nodalList = asArr(planetsSliceData?.lunarNodes).map((r) => asRec(r)!).filter(Boolean);
  const allSlicePlanets = [...classicalList, ...nodalList];
  const housesList = asArr(housesSliceData?.houses).map((r) => asRec(r)!).filter(Boolean);

  // Ascendant Sign Index resolution (prefer chartJson, fallback housesSlice H1)
  const chartAsc = chartJson?.planets?.find((p) => p.name === 'Ascendant');
  const house1Rec = housesList.find((h) => asNum(h.houseNumber) === 1);
  const ascendantSignIndex =
    typeof chartAsc?.signIndex === 'number'
      ? chartAsc.signIndex
      : normSignIndex(
          typeof house1Rec?.wholeSignName === 'string' ? house1Rec.wholeSignName : null,
          0
        );

  // Determine active placements for D1 + track frame shifts honestly
  const vargasResolved = chartJson ? resolveCompleteVargas(chartJson) : null;
  const d1RawPlacements = vargasResolved?.D1?.placements || [];
  const bhavaPlanets = asArr(asRec(asRec(chartJson)?.bhavaChalit)?.planets)
    .map((r) => asRec(r))
    .filter((r): r is Record<string, unknown> => Boolean(r));
  const kpPlanets = chartJson?.kp?.significators || [];

  const frameShifts: KundliFrameShiftSummary[] = [];
  const shiftMap = new Map<string, { d1House: number; activeHouse: number }>();

  const planetPlacementByName = new Map<string, KundliPlacementInput>();
  const natalPlanets: KundliPlanetMeta[] = [];

  for (const name of NINE_GRAHAS) {
    const chartPl = chartJson?.planets?.find((p) => p.name === name);
    const vargaPl = d1RawPlacements.find((p) => p.name === name);
    const slicePl = allSlicePlanets.find((p) => String(p.planet) === name);
    const slicePos = asRec(slicePl?.positions);
    const sliceOp = asRec(slicePl?.operating);

    const signIndex =
      typeof chartPl?.signIndex === 'number'
        ? chartPl.signIndex
        : typeof vargaPl?.signIndex === 'number'
        ? vargaPl.signIndex
        : normSignIndex(typeof slicePos?.sign === 'string' ? slicePos.sign : null, 0);

    const d1WholeHouse =
      asNum(slicePos?.d1House) ??
      (typeof chartPl?.house === 'number' ? chartPl.house : null) ??
      houseFromSign(signIndex, ascendantSignIndex);

    let activeHouse = d1WholeHouse;
    if (houseFrame === 'sripati') {
      const sripatiFromSlice = asNum(slicePos?.sripatiHouse);
      const sripatiMatch = bhavaPlanets.find((b) => String(b.name) === name);
      const sripatiFromChart = asNum(sripatiMatch?.house);
      activeHouse = sripatiFromSlice ?? sripatiFromChart ?? d1WholeHouse;
    } else if (houseFrame === 'placidus') {
      const kpFromSlice = asNum(slicePos?.kpHouse);
      const kpFromChart = kpPlanets.find((k) => k.planet === name)?.occupiesHouse;
      activeHouse = kpFromSlice ?? kpFromChart ?? d1WholeHouse;
    }

    // Notice: on South Indian charts, signs stay fixed to their Rashi cell while houseOverlays follow activeHouse;
    // on North Indian charts, house numbers are fixed diamonds so shifted planets appear in activeHouse when supportsFrameSwitch is true!
    const useActiveHouse = lens.supportsFrameSwitch ? activeHouse : d1WholeHouse;
    if (houseFrame !== 'whole_sign' && activeHouse !== d1WholeHouse) {
      shiftMap.set(name, { d1House: d1WholeHouse, activeHouse });
      frameShifts.push({
        planet: name,
        d1House: d1WholeHouse,
        activeHouse,
        frameLabel: formatFrameTitle(houseFrame),
      });
    }

    planetPlacementByName.set(name, {
      name,
      signIndex,
      house: useActiveHouse,
    });

    natalPlanets.push({
      name,
      isRetrograde: Boolean(chartPl?.isRetrograde ?? sliceOp?.isRetrograde),
    });
  }

  const d1Placements: KundliPlacementInput[] = [
    { name: 'Ascendant', signIndex: ascendantSignIndex, house: 1 },
    ...Array.from(planetPlacementByName.values()),
  ];

  // Build baseline inspector details for every planet & every house
  const planetDetails: Record<string, KundliPlanetInspectorDetail> = {};
  for (const name of NINE_GRAHAS) {
    const chartPl = chartJson?.planets?.find((p) => p.name === name);
    const slicePl = allSlicePlanets.find((p) => String(p.planet) === name);
    const slicePos = asRec(slicePl?.positions);
    const placement = planetPlacementByName.get(name)!;
    const signName =
      (typeof slicePos?.sign === 'string' && slicePos.sign) ||
      chartPl?.sign ||
      VEDIC_SIGNS[placement.signIndex];
    const d1House = asNum(slicePos?.d1House) ?? chartPl?.house ?? placement.house;
    const dms =
      (typeof slicePos?.dms === 'string' && slicePos.dms) ||
      chartPl?.dms ||
      (typeof chartPl?.degreeInSign === 'number' ? `${chartPl.degreeInSign.toFixed(1)}°` : '—');
    const nakshatra =
      (typeof slicePos?.nakshatra === 'string' && slicePos.nakshatra) ||
      chartPl?.nakshatra ||
      '—';

    planetDetails[name] = {
      planet: name,
      entityRef: `planet:${name}`,
      sign: signName,
      d1House,
      activeHouse: placement.house,
      dms,
      nakshatra,
      facts: [
        { label: 'D1 Sign', value: `${signName} (${dms})` },
        {
          label: houseFrame === 'whole_sign' ? 'House' : `${formatFrameTitle(houseFrame)}`,
          value:
            shiftMap.has(name)
              ? `H${placement.house} (Whole-Sign H${d1House})`
              : `H${placement.house}`,
        },
        { label: 'Nakshatra', value: nakshatra },
      ],
    };
  }

  const houseDetails: Record<number, KundliHouseInspectorDetail> = {};
  for (let h = 1; h <= 12; h++) {
    const hRec = housesList.find((r) => asNum(r.houseNumber) === h);
    const fallbackSignIndex = (ascendantSignIndex + h - 1) % 12;
    const signName =
      (typeof hRec?.wholeSignName === 'string' && hRec.wholeSignName) ||
      VEDIC_SIGNS[fallbackSignIndex];
    const bhaveshaSubject =
      typeof hRec?.bhaveshaSubject === 'string' ? hRec.bhaveshaSubject : null;
    const bhaveshaPlacedInHouse =
      asNum(hRec?.bhaveshaPlacedInHouse) ??
      (bhaveshaSubject ? planetPlacementByName.get(bhaveshaSubject)?.house ?? null : null);
    const occupants = Array.from(planetPlacementByName.values())
      .filter((pl) => pl.house === h)
      .map((pl) => pl.name);

    const savBindus =
      asNum(hRec?.savBindus) ??
      (chartJson?.ashtakavarga?.sarva?.[fallbackSignIndex] ?? null);
    const bhavabalaVirupas = asNum(hRec?.bhavabalaVirupas);
    const bhavabalaRupas =
      asNum(hRec?.bhavabalaRupas) ??
      (bhavabalaVirupas !== null ? Number((bhavabalaVirupas / 60).toFixed(2)) : null);

    houseDetails[h] = {
      houseNumber: h,
      entityRef: `house:${h}`,
      signName,
      bhaveshaSubject,
      bhaveshaPlacedInHouse,
      occupants,
      facts: [
        { label: 'Sign', value: signName },
        ...(bhaveshaSubject
          ? [
              {
                label: 'Bhavesha (Lord)',
                value: bhaveshaPlacedInHouse
                  ? `${bhaveshaSubject} → H${bhaveshaPlacedInHouse}`
                  : bhaveshaSubject,
              },
            ]
          : []),
        ...(savBindus !== null
          ? [
              {
                label: 'SAV Bindus',
                value: `${savBindus} pts`,
                tone:
                  savBindus >= 30
                    ? ('support' as const)
                    : savBindus <= 25
                    ? ('friction' as const)
                    : ('brass' as const),
              },
            ]
          : []),
        ...(bhavabalaRupas !== null
          ? [
              {
                label: 'Bhavabala',
                value: `${bhavabalaRupas.toFixed(2)} R${
                  bhavabalaVirupas !== null ? ` (${Math.round(bhavabalaVirupas)}v)` : ''
                }`,
              },
            ]
          : []),
      ],
    };
  }

  const houseOverlays: Record<number, KundliHouseOverlay> = {};
  const planetOverlays: Record<string, KundliPlanetOverlay> = {};
  let arcs: KundliOverlayArc[] = [];
  let transitsByHouse: Record<number, KundliTransitToken[]> | undefined;
  let transitsBySign: Record<number, KundliTransitToken[]> | undefined;
  let pairedDivisional: KundliPairedDivisionalChart | null = null;
  let legend: KundliLegendEntry[] = [];
  let summaryNote = '';
  let partialDataWarning: string | null = null;
  let yogaDoshaOptions: KundliYogaDoshaOption[] = [];
  let resolvedYogaDoshaId: string | null = null;
  let resolvedFocusedPlanet: string | null =
    selectedPlanet && NINE_GRAHAS.includes(selectedPlanet as (typeof NINE_GRAHAS)[number])
      ? selectedPlanet
      : null;

  const focusPlanet =
    hoveredPlanet && NINE_GRAHAS.includes(hoveredPlanet as (typeof NINE_GRAHAS)[number])
      ? hoveredPlanet
      : resolvedFocusedPlanet;

  // ── LENS IMPLEMENTATIONS (100% authorized engine data, zero invented formulas) ──

  if (lensId === 'standard') {
    for (const [pName, shift] of shiftMap.entries()) {
      planetOverlays[pName] = {
        dotTone: 'brass',
        badgeText: `←${shift.d1House}`,
        badgeTone: 'brass',
        tooltip: `${pName} shifts from Whole-Sign H${shift.d1House} to ${formatFrameTitle(
          houseFrame
        )} H${shift.activeHouse}`,
      };
    }
    legend =
      shiftMap.size > 0
        ? [
            { label: `${formatFrameTitle(houseFrame)} shift from D1`, tone: 'brass', swatchKind: 'dot' },
            { label: '←# shows Whole-Sign house', tone: 'neutral', swatchKind: 'tag' },
          ]
        : [{ label: `${formatFrameTitle(houseFrame)} natal placement`, tone: 'neutral', swatchKind: 'tag' }];

    summaryNote =
      shiftMap.size > 0
        ? `${shiftMap.size} Graha${shiftMap.size === 1 ? '' : 's'} shift house under ${formatFrameTitle(
            houseFrame
          )} (${frameShifts.map((s) => `${s.planet} H${s.d1House}→H${s.activeHouse}`).join(', ')}).`
        : `All nine Grahas occupy the same houses in ${formatFrameTitle(houseFrame)} as Whole-Sign D1.`;
  } else if (lensId === 'planetary-health') {
    if (!planetsSliceData) {
      partialDataWarning = 'Planetary 5D health vectors are loading or unavailable for this profile.';
    }
    for (const cl of classicalList) {
      const name = String(cl.planet);
      const dims = asArr(cl.phiDimensions).map((d) => asRec(d)!).filter(Boolean);
      const measuredCount = dims.filter((d) => String(d.measurementState) === 'measured').length;
      const comp = asRec(cl.competingInfluences);
      const sup = asNum(comp?.supportingCount);
      const con = asNum(comp?.constrainingCount);
      const pos = asRec(cl.positions);
      const d1Dig = typeof pos?.d1Dignity === 'string' ? pos.d1Dignity : '';
      const op = asRec(cl.operating);
      const isCombust = Boolean(op?.isCombust);

      let tone: KundliOverlayTone = 'neutral';
      if (sup !== null && con !== null) {
        if (sup > con && !d1Dig.toLowerCase().includes('debil') && !isCombust) tone = 'support';
        else if (con > sup || d1Dig.toLowerCase().includes('debil') || isCombust) tone = 'friction';
        else tone = 'brass';
      } else if (measuredCount >= 4) {
        tone = 'support';
      } else if (measuredCount > 0) {
        tone = 'brass';
      }

      const badgeText =
        sup !== null && con !== null
          ? `+${sup}/−${con}`
          : dims.length > 0
          ? `${measuredCount}/${dims.length}D`
          : undefined;

      planetOverlays[name] = {
        dotTone: tone,
        badgeText,
        badgeTone: tone,
        tooltip: `${name} · ${measuredCount}/5 dimensions measured${
          sup !== null && con !== null ? ` · +${sup} supporting / −${con} constraining` : ''
        }`,
      };

      if (planetDetails[name]) {
        planetDetails[name].facts.push(
          { label: '5D Coverage', value: `${measuredCount}/${dims.length || 5} measured`, tone },
          ...(sup !== null && con !== null
            ? [{ label: 'Channels (PH-D04)', value: `+${sup} supporting · −${con} constraining`, tone }]
            : [])
        );
        for (const d of dims.slice(0, 5)) {
          const dv = typeof d.displayValue === 'string' ? d.displayValue : String(d.measurementState || '—');
          planetDetails[name].facts.push({
            label: String(d.dimensionId || d.property || 'Dimension'),
            value: dv,
          });
        }
        planetDetails[name].note =
          'PH-D01..PH-D05 are preserved as five separate dimensions; no single overall planet health grade is collapsed.';
      }
    }

    for (const nd of nodalList) {
      const name = String(nd.planet);
      const dims = asArr(nd.dimensions).map((d) => asRec(d)!).filter(Boolean);
      const ceil = String(nd.reliabilityCeiling || 'provisional');
      planetOverlays[name] = {
        dotTone: ceil === 'usable' ? 'neutral' : 'brass',
        badgeText: '7D*',
        badgeTone: 'brass',
        tooltip: `${name} · Evaluated via separate 7D Nodal Condition Profile (never mixed with classical Shadbala)`,
      };
      if (planetDetails[name]) {
        planetDetails[name].facts.push(
          { label: 'Profile Class', value: 'Nodal 7D Vector (NC-D01..07)', tone: 'brass' },
          { label: 'Node Convention', value: String(nd.nodeCalculationConvention || 'mean') },
          { label: 'Dimensions Populated', value: `${dims.length}/7` }
        );
        planetDetails[name].note =
          'Lunar nodes carry dedicated 7D nodal indicators without classical Shadbala or Ashtakavarga.';
      }
    }

    legend = [
      { label: 'Supporting channels lead', tone: 'support', swatchKind: 'dot' },
      { label: 'Mixed / provisional balance', tone: 'brass', swatchKind: 'dot' },
      { label: 'Constraining pressure leads', tone: 'friction', swatchKind: 'dot' },
      { label: '7D* Nodal isolated vector', tone: 'brass', swatchKind: 'tag' },
    ];
    summaryNote =
      'Displays PH-D04 supporting vs. constraining counts (+S/−C) across the 7 classical Grahas while isolating Rahu & Ketu on 7D* nodal metrics.';
  } else if (lensId === 'planetary-capacity') {
    const shadbalaChartRows = chartJson?.shadbala?.planets || [];
    let anyFound = false;

    for (const name of ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'] as const) {
      const cl = classicalList.find((p) => String(p.planet) === name);
      const sb = asRec(cl?.shadbala);
      const chartSb = shadbalaChartRows.find((r) => r.planet === name);

      const ratio = asNum(sb?.bphsUncappedRatio) ?? (typeof chartSb?.ratio === 'number' ? chartSb.ratio : null);
      const totalRupas = asNum(sb?.totalRupas) ?? (typeof chartSb?.totalRupas === 'number' ? chartSb.totalRupas : null);
      const minRupas = asNum(sb?.bphsMinRupas) ?? (typeof chartSb?.requiredRupas === 'number' ? chartSb.requiredRupas : null);

      if (ratio !== null) {
        anyFound = true;
        const tone: KundliOverlayTone =
          ratio >= 1.25 ? 'support' : ratio >= 1.0 ? 'brass' : 'friction';
        planetOverlays[name] = {
          dotTone: tone,
          badgeText: `${ratio.toFixed(2)}×`,
          badgeTone: tone,
          tooltip: `${name}: ${ratio.toFixed(2)}× BPHS minimum${
            totalRupas !== null ? ` (${totalRupas.toFixed(2)} Rupas)` : ''
          }`,
        };
        if (planetDetails[name]) {
          planetDetails[name].facts.push(
            { label: 'BPHS Uncapped Ratio', value: `${ratio.toFixed(2)}× minimum`, tone },
            ...(totalRupas !== null
              ? [{ label: 'Total Shadbala', value: `${totalRupas.toFixed(2)} Rupas` }]
              : []),
            ...(minRupas !== null
              ? [{ label: 'BPHS Threshold', value: `${minRupas.toFixed(2)} Rupas` }]
              : [])
          );
        }
      } else {
        planetOverlays[name] = {
          dotTone: 'muted',
          badgeText: '—',
          badgeTone: 'muted',
          tooltip: `${name}: Shadbala ratio unavailable`,
        };
      }
    }

    // Strict Zero-vs-Null Integrity: Rahu & Ketu NEVER get Shadbala values
    for (const nodeName of ['Rahu', 'Ketu'] as const) {
      planetOverlays[nodeName] = {
        dotTone: 'muted',
        badgeText: '∅',
        badgeTone: 'muted',
        tooltip: `${nodeName}: N/A in classical Shadbala (never synthesized or coerced to zero).`,
      };
      if (planetDetails[nodeName]) {
        planetDetails[nodeName].facts.push({
          label: 'Classical Shadbala',
          value: 'N/A (Not Applicable to Nodes)',
          tone: 'muted',
        });
        planetDetails[nodeName].note =
          'Rahu and Ketu are shadow nodes (Chaya Graha) with no classical Shadbala Rupas or BAV bindus.';
      }
    }

    if (!anyFound) {
      partialDataWarning = 'Shadbala ratios are not yet populated for this chart.';
    }
    legend = [
      { label: '≥1.25× Strong BPHS reserve', tone: 'support', swatchKind: 'dot' },
      { label: '1.00–1.24× Meets minimum', tone: 'brass', swatchKind: 'dot' },
      { label: '<1.00× Below BPHS threshold', tone: 'friction', swatchKind: 'dot' },
      { label: '∅ Classical Shadbala N/A (Nodes)', tone: 'muted', swatchKind: 'tag' },
    ];
    summaryNote =
      'Uncapped BPHS Shadbala ratios (total Rupas ÷ classical minimum). Nodes explicitly show ∅ N/A.';
  } else if (lensId === 'planetary-authority') {
    for (const name of NINE_GRAHAS) {
      const cl = classicalList.find((p) => String(p.planet) === name);
      const pos = asRec(cl?.positions);
      const op = asRec(cl?.operating);
      const func = asRec(cl?.functionalOrientation);
      const chartPl = chartJson?.planets?.find((p) => p.name === name);

      const dignityStr =
        (typeof pos?.d1Dignity === 'string' && pos.d1Dignity) || chartPl?.dignity || '';
      const isVargottama = Boolean(pos?.isVargottama);
      const isCombust = Boolean(op?.isCombust);
      const isGandanta = Boolean(pos?.isGandanta);
      const isYogakaraka = Boolean(func?.isYogakaraka);
      const isMaraka = Boolean(func?.isConditionalMaraka);

      const digAbbr = abbreviateDignity(dignityStr);
      let badgeText = digAbbr?.badge;
      let tone: KundliOverlayTone = digAbbr?.tone || 'neutral';

      if (isYogakaraka) {
        badgeText = 'Yk';
        tone = 'brass';
      } else if (isCombust) {
        badgeText = 'C';
        tone = 'friction';
      } else if (isVargottama && (!digAbbr || digAbbr.tone === 'neutral')) {
        badgeText = 'Vg';
        tone = 'support';
      } else if (isGandanta) {
        badgeText = 'Gd';
        tone = 'friction';
      }

      if (name === 'Rahu' || name === 'Ketu') {
        badgeText = 'Node';
        tone = 'neutral';
      }

      planetOverlays[name] = {
        dotTone: tone,
        badgeText,
        badgeTone: tone,
        tooltip: [
          name,
          dignityStr || null,
          isYogakaraka ? 'Yogakaraka' : null,
          isVargottama ? 'Vargottama' : null,
          isCombust ? 'Combust' : null,
          isGandanta ? 'Gandanta' : null,
          isMaraka ? 'Conditional Maraka' : null,
        ]
          .filter(Boolean)
          .join(' · '),
      };

      if (planetDetails[name]) {
        if (dignityStr) {
          planetDetails[name].facts.push({ label: 'D1 Dignity', value: dignityStr, tone: digAbbr?.tone });
        }
        const tags = [
          isYogakaraka ? 'Yogakaraka' : null,
          isVargottama ? 'Vargottama' : null,
          isCombust ? 'Combust (Asta)' : null,
          isGandanta ? 'Gandanta' : null,
          typeof func?.role === 'string' ? func.role : null,
        ].filter(Boolean) as string[];
        if (tags.length > 0) {
          planetDetails[name].facts.push({ label: 'Authority Tags', value: tags.join(' · '), tone });
        }
      }
    }

    legend = [
      { label: 'Ex / Mt / Own / Vg (Essential Support)', tone: 'support', swatchKind: 'tag' },
      { label: 'Yk Yogakaraka Pillar', tone: 'brass', swatchKind: 'tag' },
      { label: 'Deb / C (Combust) / Gd (Gandanta)', tone: 'friction', swatchKind: 'tag' },
    ];
    summaryNote =
      'Maps essential sign dignity, Vargottama alignment, Yogakaraka standing, combustion, and Gandanta across D1.';
  } else if (lensId === 'house-strength') {
    let anySav = false;
    for (let h = 1; h <= 12; h++) {
      const hRec = housesList.find((r) => asNum(r.houseNumber) === h);
      const signIdx = (ascendantSignIndex + h - 1) % 12;
      const sav =
        asNum(hRec?.savBindus) ??
        (chartJson?.ashtakavarga?.sarva?.[signIdx] ?? null);

      if (sav !== null) {
        anySav = true;
        let fillColor = 'rgba(184, 150, 90, 0.09)';
        let tone: KundliOverlayTone = 'brass';
        if (sav >= 30) {
          fillColor = 'rgba(45, 106, 79, 0.14)';
          tone = 'support';
        } else if (sav <= 25) {
          fillColor = 'rgba(158, 68, 56, 0.12)';
          tone = 'friction';
        }
        houseOverlays[h] = {
          fillColor,
          cornerTag: `${sav}`,
          cornerTagTone: tone,
        };
      }
    }
    if (!anySav) {
      partialDataWarning = 'Sarvashtakavarga (SAV) house bindus are unavailable for this chart.';
    }
    legend = [
      { label: '30+ pts Abundant SAV reserve', tone: 'support', swatchKind: 'fill' },
      { label: '26–29 pts Balanced SAV bandwidth', tone: 'brass', swatchKind: 'fill' },
      { label: '≤25 pts Tight SAV bandwidth', tone: 'friction', swatchKind: 'fill' },
    ];
    summaryNote =
      'House shading reflects Sarvashtakavarga (SAV) bindu totals; click any house for Bhavabala Rupas and Bhavesha lordship.';
  } else if (lensId === 'lordship-kendra') {
    // Structural Kendra (1,4,7,10) & Trikona (1,5,9) — House 1 deduplicated as K·T
    for (let h = 1; h <= 12; h++) {
      const isKendra = h === 1 || h === 4 || h === 7 || h === 10;
      const isTrikona = h === 1 || h === 5 || h === 9;
      if (isKendra && isTrikona) {
        houseOverlays[h] = {
          fillColor: 'rgba(184, 150, 90, 0.14)',
          cornerTag: 'K·T',
          cornerTagTone: 'brass',
        };
      } else if (isKendra) {
        houseOverlays[h] = {
          fillColor: 'rgba(184, 150, 90, 0.08)',
          cornerTag: 'K',
          cornerTagTone: 'brass',
        };
      } else if (isTrikona) {
        houseOverlays[h] = {
          fillColor: 'rgba(45, 106, 79, 0.08)',
          cornerTag: 'T',
          cornerTagTone: 'support',
        };
      }
    }

    // Default focus planet if none chosen: Lagnesh (H1 lord)
    const lagnesh = houseDetails[1]?.bhaveshaSubject || null;
    const activeLord =
      focusPlanet ||
      (selectedHouse ? houseDetails[selectedHouse]?.bhaveshaSubject : null) ||
      lagnesh;

    if (activeLord) {
      resolvedFocusedPlanet = resolvedFocusedPlanet || activeLord;
      const cl = classicalList.find((p) => String(p.planet) === activeLord);
      const func = asRec(cl?.functionalOrientation);
      const fp = asRec(cl?.houseFootprint);
      const fromHouses = asArr(func?.governedHouses).map(Number).filter((n) => n >= 1 && n <= 12);
      const fpGov = asArr(fp?.governedHouses).map(Number).filter((n) => n >= 1 && n <= 12);
      const governed =
        fromHouses.length > 0
          ? fromHouses
          : fpGov.length > 0
          ? fpGov
          : Object.values(houseDetails)
              .filter((hd) => hd.bhaveshaSubject === activeLord)
              .map((hd) => hd.houseNumber);

      const occupiedHouse = planetPlacementByName.get(activeLord)?.house;
      planetOverlays[activeLord] = {
        highlighted: true,
        dotTone: 'brass',
        badgeText: governed.length > 0 ? `L${governed.join(',')}` : 'Lord',
        badgeTone: 'brass',
      };

      if (occupiedHouse) {
        for (const gh of governed) {
          const prev = houseOverlays[gh] || {};
          houseOverlays[gh] = {
            ...prev,
            strokeColor: '#2D6A4F',
            strokeWidth: 1.4,
          };
          if (gh !== occupiedHouse) {
            arcs.push({
              id: `lord-${activeLord}-${occupiedHouse}-${gh}`,
              fromHouse: occupiedHouse,
              toHouse: gh,
              tone: 'support',
              highlighted: true,
              label: `H${gh}L`,
            });
          }
        }
      }
    }

    legend = [
      { label: 'K·T Lagna (Angular + Trinal)', tone: 'brass', swatchKind: 'fill' },
      { label: 'K Kendra (4, 7, 10) Action Pillar', tone: 'brass', swatchKind: 'tag' },
      { label: 'T Trikona (5, 9) Dharma Pillar', tone: 'support', swatchKind: 'fill' },
      { label: 'Lordship link (Placed → Ruled)', tone: 'support', swatchKind: 'arc' },
    ];
    summaryNote = activeLord
      ? `Tracing ${activeLord} lordship pathways across Kendra & Trikona anchors (hover or click any planet/house to switch).`
      : 'Highlights Kendra (1,4,7,10) and Trikona (1,5,9) architecture; select a planet or house to trace lordship links.';
  } else if (lensId === 'aspects') {
    const relSummary = asRec(planetsSliceData?.relationalSummary);
    const drishtiEdges = asArr(relSummary?.grahaDrishtiEdges).map((e) => asRec(e)!).filter(Boolean);

    // Pick sensible default planet if none hovered/selected so sightlines render immediately
    const defaultAspectPlanet =
      classicalList.find((c) => {
        const fp = asRec(c.houseFootprint);
        return asArr(fp?.aspectedHouses).length > 0;
      })?.planet ||
      drishtiEdges[0]?.source ||
      'Jupiter';

    const targetPlanet =
      focusPlanet ||
      (typeof defaultAspectPlanet === 'string' ? defaultAspectPlanet : 'Jupiter');
    resolvedFocusedPlanet = resolvedFocusedPlanet || targetPlanet;

    const targetPlacement = planetPlacementByName.get(targetPlanet);
    const sourceHouse = targetPlacement?.house;

    // Collect authorized Drishti destinations for targetPlanet
    const edgesForPlanet = drishtiEdges.filter(
      (e) => String(e.source || '').toLowerCase() === targetPlanet.toLowerCase()
    );
    const slicePl = allSlicePlanets.find((p) => String(p.planet) === targetPlanet);
    const fp = asRec(slicePl?.houseFootprint);
    const fpAspectedHouses = asArr(fp?.aspectedHouses)
      .map(Number)
      .filter((h) => h >= 1 && h <= 12);
    const fpAspectedPlanets = new Set(
      asArr(fp?.aspectedPlanets).map((p) => String(p).toLowerCase())
    );

    const aspectTargetSet = new Map<number, { type: string; special: boolean }>();
    for (const edge of edgesForPlanet) {
      const th = asNum(edge.targetHouse);
      if (th && th >= 1 && th <= 12) {
        const dt = String(edge.drishtiType || '7th_full');
        aspectTargetSet.set(th, {
          type: dt,
          special: !dt.includes('7th'),
        });
      }
    }
    for (const h of fpAspectedHouses) {
      if (!aspectTargetSet.has(h)) {
        const diff = sourceHouse ? ((h - sourceHouse + 12) % 12) + 1 : 7;
        aspectTargetSet.set(h, {
          type: diff === 7 ? '7th_full' : `${diff}th_special`,
          special: diff !== 7,
        });
      }
    }

    // Standard Parashari classical fallback ONLY when planets slice was not loaded yet
    if (aspectTargetSet.size === 0 && sourceHouse) {
      const addOffset = (off: number, label: string, special: boolean) => {
        const th = ((sourceHouse - 1 + off - 1) % 12) + 1;
        aspectTargetSet.set(th, { type: label, special });
      };
      addOffset(7, '7th_full', false);
      if (targetPlanet === 'Mars') {
        addOffset(4, '4th_special', true);
        addOffset(8, '8th_special', true);
      } else if (targetPlanet === 'Jupiter' || targetPlanet === 'Rahu' || targetPlanet === 'Ketu') {
        addOffset(5, '5th_special', true);
        addOffset(9, '9th_special', true);
      } else if (targetPlanet === 'Saturn') {
        addOffset(3, '3rd_special', true);
        addOffset(10, '10th_special', true);
      }
    }

    if (sourceHouse) {
      houseOverlays[sourceHouse] = {
        fillColor: 'rgba(184, 150, 90, 0.14)',
        cornerTag: 'Src',
        cornerTagTone: 'brass',
      };
    }

    planetOverlays[targetPlanet] = {
      highlighted: true,
      dotTone: 'brass',
      badgeText: 'Eye',
      badgeTone: 'brass',
    };

    for (const [toH, meta] of aspectTargetSet.entries()) {
      const isSpecial = meta.special;
      houseOverlays[toH] = {
        fillColor: isSpecial ? 'rgba(184, 150, 90, 0.10)' : 'rgba(45, 106, 79, 0.10)',
        cornerTag: meta.type.replace('_special', '*').replace('_full', ''),
        cornerTagTone: isSpecial ? 'brass' : 'support',
      };
      if (sourceHouse && toH !== sourceHouse) {
        arcs.push({
          id: `drishti-${targetPlanet}-${sourceHouse}-${toH}`,
          fromHouse: sourceHouse,
          toHouse: toH,
          tone: isSpecial ? 'brass' : 'support',
          dashed: isSpecial,
          highlighted: true,
        });
      }
    }

    for (const name of NINE_GRAHAS) {
      if (name === targetPlanet) continue;
      const plHouse = planetPlacementByName.get(name)?.house;
      const hitByHouse = plHouse ? aspectTargetSet.has(plHouse) : false;
      const hitByName = fpAspectedPlanets.has(name.toLowerCase());
      if (hitByHouse || hitByName) {
        planetOverlays[name] = {
          dotTone: 'support',
          highlighted: false,
          tooltip: `${name} receives Drishti from ${targetPlanet}`,
        };
      } else {
        planetOverlays[name] = { dimmed: true };
      }
    }

    if (planetDetails[targetPlanet]) {
      const list = Array.from(aspectTargetSet.entries())
        .sort((a, b) => a[0] - b[0])
        .map(([h, m]) => `H${h} (${m.type.replace('_', ' ')})`);
      planetDetails[targetPlanet].facts.push({
        label: 'Outgoing Drishti',
        value: list.join(' · ') || '—',
        tone: 'brass',
      });
    }

    legend = [
      { label: '7th full Parashari aspect', tone: 'support', swatchKind: 'arc' },
      { label: 'Special Drishti (Ma 4/8 · Ju 5/9 · Sa 3/10)', tone: 'brass', swatchKind: 'arc' },
    ];
    summaryNote = `Showing ${targetPlanet} Parashari Graha Drishti from H${sourceHouse ?? '?'} onto ${aspectTargetSet.size} target houses.`;
  } else if (lensId === 'dispositors') {
    const d1Disp = asRec(dispositorsSliceData?.d1Dispositor);
    const deps = asArr(d1Disp?.subjectDependencies).map((r) => asRec(r)!).filter(Boolean);

    if (deps.length === 0) {
      partialDataWarning = 'Dispositor network slice is loading or unavailable for this profile.';
    }

    const activeChainSet = new Set<string>();
    if (focusPlanet) {
      const match = deps.find((d) => String(d.subject) === focusPlanet);
      const chain = asArr(match?.chainPathSubjects).map((s) => String(s));
      for (const member of chain) activeChainSet.add(member);
      activeChainSet.add(focusPlanet);
    }

    for (const dep of deps) {
      const subj = String(dep.subject || '');
      const dir = typeof dep.directDispositorSubject === 'string' ? dep.directDispositorSubject : '';
      const isSelf = Boolean(dep.isSelfDisposited);
      const isCycle = Boolean(dep.isInCycle);
      const isParivartana = Boolean(dep.inParivartana);
      const inFocusedChain = activeChainSet.size === 0 || activeChainSet.has(subj);

      const tone: KundliOverlayTone = isSelf
        ? 'support'
        : isParivartana || isCycle
        ? 'brass'
        : 'neutral';

      planetOverlays[subj] = {
        dotTone: tone,
        badgeText: isSelf ? 'Self' : isParivartana ? 'Par' : isCycle ? 'Cyc' : dir ? `→${KUNDLI_PLANET_CODE[dir] || dir.slice(0, 2)}` : undefined,
        badgeTone: tone,
        dimmed: !inFocusedChain,
        highlighted: activeChainSet.size > 0 && activeChainSet.has(subj),
        tooltip: typeof dep.qualitativeSummary === 'string' ? dep.qualitativeSummary : `${subj} → ${dir}`,
      };

      const fromH = planetPlacementByName.get(subj)?.house;
      const toH = dir ? planetPlacementByName.get(dir)?.house : undefined;
      if (fromH && toH && subj !== dir && fromH !== toH) {
        arcs.push({
          id: `disp-${subj}-${dir}`,
          fromHouse: fromH,
          toHouse: toH,
          tone: isParivartana ? 'brass' : isCycle ? 'brass' : 'neutral',
          dashed: isCycle && !isParivartana,
          highlighted: activeChainSet.size > 0 && activeChainSet.has(subj),
          dimmed: !inFocusedChain,
        });
      }

      if (planetDetails[subj]) {
        planetDetails[subj].facts.push(
          { label: 'Sign Dispositor', value: isSelf ? `${subj} (Self-Disposited)` : dir || '—', tone },
          ...(typeof dep.nakshatraLordSubject === 'string'
            ? [{ label: 'Nakshatra Lord', value: dep.nakshatraLordSubject }]
            : []),
          ...(asArr(dep.chainPathSubjects).length > 0
            ? [{ label: 'Dependency Chain', value: asArr(dep.chainPathSubjects).map(String).join(' → ') }]
            : [])
        );
        if (typeof dep.qualitativeSummary === 'string') {
          planetDetails[subj].note = dep.qualitativeSummary;
        }
      }
    }

    legend = [
      { label: 'Self-Disposited Basin', tone: 'support', swatchKind: 'dot' },
      { label: 'Parivartana / Closed Cycle', tone: 'brass', swatchKind: 'arc' },
      { label: 'Direct Dispositor Hop', tone: 'neutral', swatchKind: 'arc' },
    ];
    summaryNote = focusPlanet
      ? `Isolating ${focusPlanet} sign-lord dispositor chain (${activeChainSet.size} linked Grahas).`
      : 'Rashi dispositor routing across all nine Grahas; hover or select a planet to isolate its dependency chain.';
  } else if (lensId === 'yogas-doshas') {
    const rawYogas = asArr(yogasDoshasSliceData?.yogas).map((r) => asRec(r)!).filter(Boolean);
    const rawDoshas = asArr(yogasDoshasSliceData?.doshas).map((r) => asRec(r)!).filter(Boolean);

    const mapConfig = (r: Record<string, unknown>, kind: 'yoga' | 'dosha'): KundliYogaDoshaOption => ({
      id: String(r.configurationId || r.entityRef || r.name || ''),
      entityRef: String(r.entityRef || `config:${r.configurationId || ''}`),
      name: String(r.name || 'Configuration'),
      kind,
      qualificationState: String(r.qualificationState || 'unknown'),
      strictViewQualificationState: String(
        r.strictViewQualificationState || r.qualificationState || 'unknown'
      ),
      participants: asArr(r.participants)
        .map((p) => asRec(p))
        .filter((p): p is Record<string, unknown> => Boolean(p))
        .map((p) => ({
          subject: String(p.subject || p.planet || p.entityId || '')
            .replace(/^(planet|house|config):/i, '')
            .trim(),
          role: String(p.role || p.participantRole || ''),
          note: String(p.dignityOrPlacementNote || ''),
        })),
      summary:
        (typeof r.structuralSignificance === 'string' && r.structuralSignificance) ||
        (typeof r.originalConditionSummary === 'string' && r.originalConditionSummary) ||
        '',
    });

    yogaDoshaOptions = [
      ...rawYogas.map((y) => mapConfig(y, 'yoga')),
      ...rawDoshas.map((d) => mapConfig(d, 'dosha')),
    ];

    if (yogaDoshaOptions.length === 0) {
      partialDataWarning = 'Yoga and Dosha formations are loading or none are catalogued yet.';
    }

    const picked =
      yogaDoshaOptions.find((o) => o.id === selectedYogaDoshaId || o.entityRef === selectedYogaDoshaId) ||
      yogaDoshaOptions.find((o) => o.qualificationState === 'qualified') ||
      yogaDoshaOptions[0] ||
      null;

    if (picked) {
      resolvedYogaDoshaId = picked.id;
      const participantNames = new Set(picked.participants.map((p) => p.subject));
      const cfgTone: KundliOverlayTone = picked.kind === 'yoga' ? 'support' : 'friction';
      const strokeAccent = picked.kind === 'yoga' ? '#2D6A4F' : '#9E4438';

      for (const name of NINE_GRAHAS) {
        if (participantNames.has(name)) {
          const pInfo = picked.participants.find((p) => p.subject === name);
          const h = planetPlacementByName.get(name)?.house;
          planetOverlays[name] = {
            dotTone: cfgTone,
            highlighted: true,
            badgeText: picked.kind === 'yoga' ? 'Yog' : 'Dsh',
            badgeTone: cfgTone,
            tooltip: `${name} · ${pInfo?.role || picked.name}`,
          };
          if (h) {
            houseOverlays[h] = {
              fillColor:
                picked.kind === 'yoga'
                  ? 'rgba(45, 106, 79, 0.14)'
                  : 'rgba(158, 68, 56, 0.13)',
              strokeColor: strokeAccent,
              strokeWidth: 1.5,
              cornerTag: `H${h}`,
              cornerTagTone: cfgTone,
            };
          }
          if (planetDetails[name]) {
            planetDetails[name].facts.push({
              label: picked.kind === 'yoga' ? 'Yoga Role' : 'Dosha Role',
              value: `${picked.name}${pInfo?.role ? ` (${pInfo.role.replace(/_/g, ' ')})` : ''}`,
              tone: cfgTone,
            });
          }
        } else {
          planetOverlays[name] = { dimmed: true };
        }
      }

      // Optional D9 harmonic check spotlighting participating planets in Navamsha
      if (showD9InYogaDosha) {
        const d9Div = vargasResolved?.D9;
        const sliceDivs = asArr(vargasSliceData?.divisions).map((r) => asRec(r)!).filter(Boolean);
        const sliceD9 = sliceDivs.find((d) => String(d.division || '').toUpperCase() === 'D9');
        const d9AscSignIndex =
          typeof d9Div?.ascendantSignIndex === 'number'
            ? d9Div.ascendantSignIndex
            : asNum(sliceD9?.ascendantSignIndex) ??
              normSignIndex(
                typeof sliceD9?.ascendantSign === 'string' ? sliceD9.ascendantSign : null,
                ascendantSignIndex
              );
        const d9PlacementsRaw =
          d9Div?.placements && d9Div.placements.length > 0
            ? d9Div.placements
            : asArr(sliceD9?.placements)
                .map((p) => asRec(p))
                .filter((p): p is Record<string, unknown> => Boolean(p))
                .map((p) => {
                  const pName = String(p.name || p.planet || '');
                  const sIdx =
                    asNum(p.signIndex) ??
                    normSignIndex(typeof p.sign === 'string' ? p.sign : null, 0);
                  return {
                    name: pName,
                    signIndex: sIdx,
                    sign: VEDIC_SIGNS[sIdx],
                    house: houseFromSign(sIdx, d9AscSignIndex),
                  };
                });

        if (d9PlacementsRaw.length > 0) {
          const d9PlanetOverlays: Record<string, KundliPlanetOverlay> = {};
          const d9HouseOverlays: Record<number, KundliHouseOverlay> = {};
          for (const name of NINE_GRAHAS) {
            if (participantNames.has(name)) {
              const pInfo = picked.participants.find((p) => p.subject === name);
              const d9Pl = d9PlacementsRaw.find((p) => p.name === name);
              d9PlanetOverlays[name] = {
                dotTone: cfgTone,
                highlighted: true,
                badgeText: picked.kind === 'yoga' ? 'Yog' : 'Dsh',
                badgeTone: cfgTone,
                tooltip: `${name} in D9 ${d9Pl ? VEDIC_SIGNS[d9Pl.signIndex] : ''} · ${
                  pInfo?.role || picked.name
                }`,
              };
              if (d9Pl?.house) {
                d9HouseOverlays[d9Pl.house] = {
                  fillColor:
                    picked.kind === 'yoga'
                      ? 'rgba(45, 106, 79, 0.14)'
                      : 'rgba(158, 68, 56, 0.13)',
                  strokeColor: strokeAccent,
                  strokeWidth: 1.5,
                  cornerTag: `H${d9Pl.house}`,
                  cornerTagTone: cfgTone,
                };
              }
            } else {
              d9PlanetOverlays[name] = { dimmed: true };
            }
          }

          pairedDivisional = {
            code: 'D9',
            title: 'Navamsha (D9) Harmonic',
            subtitle: `${VEDIC_SIGNS[d9AscSignIndex]} Lagna`,
            centerTitle: 'D9',
            centerSub: 'Navamsha',
            ascendantSignIndex: d9AscSignIndex,
            placements: [
              { name: 'Ascendant', signIndex: d9AscSignIndex, house: 1 },
              ...d9PlacementsRaw
                .filter((p) => p.name !== 'Ascendant')
                .map((p) => ({ name: p.name, signIndex: p.signIndex, house: p.house })),
            ],
            overlay: {
              houseOverlays: d9HouseOverlays,
              planetOverlays: d9PlanetOverlays,
              hoveredPlanet,
            },
          };
        }
      }

      summaryNote = `${picked.name} (${picked.qualificationState.replace(/_/g, ' ')}) spotlights ${
        picked.participants.map((p) => p.subject).join(' + ') || 'chart anchors'
      } without subtracting Yogas from Doshas.`;
    }

    legend = [
      { label: 'Yoga participant & house anchor', tone: 'support', swatchKind: 'fill' },
      { label: 'Dosha participant & house anchor', tone: 'friction', swatchKind: 'fill' },
    ];
  } else if (lensId === 'divisional-reinforcement') {
    const comparisons = asArr(vargasSliceData?.d1VsD9Comparisons)
      .map((r) => asRec(r)!)
      .filter(Boolean);
    const vargaDiv = vargasResolved?.[pairedDivision];
    const sliceDivs = asArr(vargasSliceData?.divisions).map((r) => asRec(r)!).filter(Boolean);
    const sliceDivMatch = sliceDivs.find(
      (d) => String(d.division || '').toUpperCase() === pairedDivision
    );

    const divAscSignIndex =
      typeof vargaDiv?.ascendantSignIndex === 'number'
        ? vargaDiv.ascendantSignIndex
        : asNum(sliceDivMatch?.ascendantSignIndex) ??
          normSignIndex(
            typeof sliceDivMatch?.ascendantSign === 'string' ? sliceDivMatch.ascendantSign : null,
            ascendantSignIndex
          );

    const divPlacementsRaw =
      vargaDiv?.placements && vargaDiv.placements.length > 0
        ? vargaDiv.placements
        : asArr(sliceDivMatch?.placements)
            .map((p) => asRec(p))
            .filter((p): p is Record<string, unknown> => Boolean(p))
            .map((p) => {
              const name = String(p.name || p.planet || '');
              const sIdx =
                asNum(p.signIndex) ??
                normSignIndex(typeof p.sign === 'string' ? p.sign : null, 0);
              return {
                name,
                signIndex: sIdx,
                sign: VEDIC_SIGNS[sIdx],
                house: houseFromSign(sIdx, divAscSignIndex),
              };
            });

    const divPlanetOverlays: Record<string, KundliPlanetOverlay> = {};
    const divHouseOverlays: Record<number, KundliHouseOverlay> = {};

    for (const name of NINE_GRAHAS) {
      const comp = comparisons.find((c) => String(c.planet) === name);
      const d1Pl = planetPlacementByName.get(name);
      const divPl = divPlacementsRaw.find((p) => p.name === name);
      const sameSign = d1Pl && divPl ? d1Pl.signIndex === divPl.signIndex : false;
      const isVargottama =
        pairedDivision === 'D9'
          ? Boolean(comp?.isVargottama ?? sameSign)
          : sameSign;
      const isPushkara = pairedDivision === 'D9' && Boolean(comp?.isPushkaraNavamsha);
      const d9Dig = pairedDivision === 'D9' && typeof comp?.d9Dignity === 'string' ? comp.d9Dignity : '';
      const d9Abbr = abbreviateDignity(d9Dig);

      const tone: KundliOverlayTone = isVargottama
        ? 'support'
        : isPushkara
        ? 'brass'
        : d9Abbr?.tone || 'neutral';

      const badgeText = isVargottama
        ? 'Vg'
        : isPushkara
        ? 'Pk'
        : d9Abbr?.badge;

      planetOverlays[name] = {
        dotTone: tone,
        badgeText,
        badgeTone: tone,
        highlighted: focusPlanet === name,
        tooltip: `${name} · D1 ${VEDIC_SIGNS_SHORT[d1Pl?.signIndex ?? 0]} → ${pairedDivision} ${
          divPl ? VEDIC_SIGNS_SHORT[divPl.signIndex] : '—'
        }${isVargottama ? ' (Vargottama)' : ''}${isPushkara ? ' (Pushkara)' : ''}`,
      };

      divPlanetOverlays[name] = {
        dotTone: tone,
        badgeText,
        badgeTone: tone,
        highlighted: focusPlanet === name,
        tooltip: `${name} in ${pairedDivision} ${divPl ? VEDIC_SIGNS[divPl.signIndex] : ''}${
          d9Dig ? ` · ${d9Dig}` : ''
        }`,
      };

      if (isVargottama && divPl) {
        divHouseOverlays[divPl.house] = {
          fillColor: 'rgba(45, 106, 79, 0.11)',
          cornerTag: 'Vg',
          cornerTagTone: 'support',
        };
      }

      if (planetDetails[name]) {
        planetDetails[name].facts.push(
          {
            label: `${pairedDivision} Sign`,
            value: divPl ? `${VEDIC_SIGNS[divPl.signIndex]} (H${divPl.house})` : '—',
            tone,
          },
          ...(pairedDivision === 'D9' && d9Dig
            ? [{ label: 'D9 Dignity', value: d9Dig, tone: d9Abbr?.tone }]
            : []),
          ...(isVargottama
            ? [{ label: 'Alignment', value: pairedDivision === 'D9' ? 'Vargottama (D1 = D9)' : 'Same Sign D1 = D10', tone: 'support' as const }]
            : []),
          ...(isPushkara
            ? [{ label: 'Navamsha Seal', value: 'Pushkara Navamsha', tone: 'brass' as const }]
            : [])
        );
      }
    }

    const divPlacementsClean: KundliPlacementInput[] = [
      { name: 'Ascendant', signIndex: divAscSignIndex, house: 1 },
      ...divPlacementsRaw
        .filter((p) => p.name !== 'Ascendant')
        .map((p) => ({ name: p.name, signIndex: p.signIndex, house: p.house })),
    ];

    pairedDivisional = {
      code: pairedDivision,
      title: pairedDivision === 'D9' ? 'Navamsha (D9)' : 'Dashamsa (D10)',
      subtitle: `${VEDIC_SIGNS[divAscSignIndex]} Lagna`,
      centerTitle: pairedDivision,
      centerSub: pairedDivision === 'D9' ? 'Navamsha' : 'Dashamsa',
      ascendantSignIndex: divAscSignIndex,
      placements: divPlacementsClean,
      overlay: {
        houseOverlays: divHouseOverlays,
        planetOverlays: divPlanetOverlays,
        hoveredPlanet,
      },
    };

    legend = [
      { label: 'Vg Vargottama (D1 & harmonic align)', tone: 'support', swatchKind: 'dot' },
      { label: 'Pk Pushkara Navamsha', tone: 'brass', swatchKind: 'tag' },
      { label: 'Hover any planet to sync D1 ↔ ' + pairedDivision, tone: 'neutral', swatchKind: 'tag' },
    ];
    summaryNote = `Paired Whole-Sign D1 alongside ${pairedDivision} (${
      pairedDivision === 'D9' ? 'Navamsa' : 'Dashamsa'
    }) with synchronized planet inspection — D9/D10 support never overrides D1 constraints.`;
  } else if (lensId === 'timing-transit') {
    const t02Rec = asRec(temporalSliceData?.t02Periods);
    const stack =
      asRec(temporalSliceData?.activeStack) ||
      asRec(t02Rec?.activeStack) ||
      asRec(chartJson?.vimshottari?.currentStack);

    const mdLord = extractLordName(stack?.mahadasha) || chartJson?.vimshottari?.currentStack?.mahadasha || null;
    const adLord = extractLordName(stack?.antardasha);
    const pdLord = extractLordName(stack?.pratyantardasha);

    const assignDashaLord = (lord: string | null, tag: 'MD' | 'AD' | 'PD', tone: KundliOverlayTone) => {
      if (!lord) return;
      const existing = planetOverlays[lord];
      planetOverlays[lord] = {
        dotTone: existing?.dotTone || tone,
        badgeText: existing?.badgeText ? `${existing.badgeText}/${tag}` : tag,
        badgeTone: tone,
        highlighted: true,
        tooltip: `${lord} · Active ${tag === 'MD' ? 'Mahadasha' : tag === 'AD' ? 'Antardasha' : 'Pratyantardasha'} Lord`,
      };
      const h = planetPlacementByName.get(lord)?.house;
      if (h && !houseOverlays[h]) {
        houseOverlays[h] = {
          fillColor:
            tone === 'brass'
              ? 'rgba(184, 150, 90, 0.13)'
              : tone === 'support'
              ? 'rgba(45, 106, 79, 0.11)'
              : 'rgba(92, 84, 73, 0.08)',
          cornerTag: tag,
          cornerTagTone: tone,
        };
      } else if (h && houseOverlays[h]) {
        houseOverlays[h] = {
          ...houseOverlays[h],
          cornerTag: `${houseOverlays[h].cornerTag}+${tag}`,
        };
      }
      if (planetDetails[lord]) {
        planetDetails[lord].facts.push({
          label: 'Active Period Role',
          value: `${tag} (${tag === 'MD' ? 'Mahadasha' : tag === 'AD' ? 'Antardasha' : 'Pratyantardasha'})`,
          tone,
        });
      }
    };

    assignDashaLord(mdLord, 'MD', 'brass');
    assignDashaLord(adLord, 'AD', 'support');
    assignDashaLord(pdLord, 'PD', 'neutral');

    // Plot Gochar sky transits from temporal slice (t03Transits.transitBodiesAtTarget) or fallback chartDailyTransits
    if (showTransits) {
      const t03 = asRec(temporalSliceData?.t03Transits);
      const sliceBodies = asArr(t03?.transitBodiesAtTarget).map((r) => asRec(r)!).filter(Boolean);
      const fallbackBodies = (dailyTransits?.planets || []).filter((p) => p.name !== 'Ascendant');

      const mapByHouse: Record<number, KundliTransitToken[]> = {};
      const mapBySign: Record<number, KundliTransitToken[]> = {};

      if (sliceBodies.length > 0) {
        for (const tb of sliceBodies) {
          const pName = String(tb.planet || '');
          if (!pName || pName === 'Ascendant') continue;
          const sIdx =
            asNum(tb.signIndex) ??
            normSignIndex(typeof tb.signName === 'string' ? tb.signName : null, 0);
          const h = houseFromSign(sIdx, ascendantSignIndex);
          const retro = Boolean(tb.isRetrograde);
          const deg = asNum(tb.degreeInSign);
          const token: KundliTransitToken = {
            planet: pName,
            code: `${KUNDLI_PLANET_CODE[pName] || pName.slice(0, 2)}${retro ? '*' : ''}`,
            isRetrograde: retro,
            signIndex: sIdx,
            house: h,
            tooltip: `Transit ${pName} in ${VEDIC_SIGNS[sIdx]}${
              deg !== null ? ` (${deg.toFixed(1)}°)` : ''
            } · Natal H${h}`,
          };
          if (!mapByHouse[h]) mapByHouse[h] = [];
          if (!mapBySign[sIdx]) mapBySign[sIdx] = [];
          mapByHouse[h].push(token);
          mapBySign[sIdx].push(token);
        }
      } else if (fallbackBodies.length > 0) {
        for (const fb of fallbackBodies) {
          const sIdx = fb.signIndex;
          const h = houseFromSign(sIdx, ascendantSignIndex);
          const token: KundliTransitToken = {
            planet: fb.name,
            code: `${KUNDLI_PLANET_CODE[fb.name] || fb.name.slice(0, 2)}${fb.isRetrograde ? '*' : ''}`,
            isRetrograde: fb.isRetrograde,
            signIndex: sIdx,
            house: h,
            tooltip: `Transit ${fb.name} in ${fb.sign} (${fb.dms}) · Natal H${h}`,
          };
          if (!mapByHouse[h]) mapByHouse[h] = [];
          if (!mapBySign[sIdx]) mapBySign[sIdx] = [];
          mapByHouse[h].push(token);
          mapBySign[sIdx].push(token);
        }
      }

      if (Object.keys(mapByHouse).length > 0) {
        transitsByHouse = mapByHouse;
        transitsBySign = mapBySign;
      }
    }

    if (!mdLord && !adLord && !pdLord) {
      partialDataWarning = 'Active Vimshottari period stack is still loading for this profile.';
    }

    legend = [
      { label: 'MD Mahadasha Lord', tone: 'brass', swatchKind: 'tag' },
      { label: 'AD Antardasha Lord', tone: 'support', swatchKind: 'tag' },
      { label: 'PD Pratyantardasha Lord', tone: 'neutral', swatchKind: 'tag' },
      ...(showTransits ? [{ label: '↗ Sky Gochar Transits', tone: 'brass' as const, swatchKind: 'tag' as const }] : []),
    ];
    summaryNote = [
      mdLord ? `MD ${mdLord}` : null,
      adLord ? `AD ${adLord}` : null,
      pdLord ? `PD ${pdLord}` : null,
    ]
      .filter(Boolean)
      .join(' · ') || 'Active Dasha stack and sky Gochar positions.';
  }

  return {
    lens,
    ascendantSignIndex,
    d1Placements,
    natalPlanets,
    overlay: {
      houseOverlays,
      planetOverlays,
      arcs,
      transitsByHouse,
      transitsBySign,
      hoveredHouse: params.hoveredHouse ?? null,
      hoveredPlanet: params.hoveredPlanet ?? null,
    },
    pairedDivisional,
    legend,
    summaryNote,
    partialDataWarning,
    frameShifts,
    yogaDoshaOptions,
    resolvedYogaDoshaId,
    resolvedFocusedPlanet,
    planetDetails,
    houseDetails,
    focusCandidates: [...NINE_GRAHAS],
  };
}
