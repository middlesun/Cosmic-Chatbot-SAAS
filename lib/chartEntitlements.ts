/**
 * CosmicCouncil — Phase 05 Shared Chart Entitlement & Preparation Model
 *
 * Separates:
 *   1. Commercial Entitlement (`saved` free up to 20 vs. `activated` permanent $5.00 one-time unlock)
 *   2. Technical Preparation  (`not_started` | `preparing` | `ready` | `failed`)
 *
 * Never conflate a commercially activated chart with its async compilation state.
 * A chart can be `activated` while still `preparing` — never charge twice.
 */

export const DEFAULT_SAVED_CHART_LIMIT = 20;
export const DEFAULT_CHART_ACTIVATION_CREDITS = 5000; // $5.00 canonical USD units (1,000 units = $1.00)

export type ChartCommercialStatus = 'saved' | 'activated';
export type ChartPreparationStatus = 'not_started' | 'preparing' | 'ready' | 'failed';

export interface ChartActivationBenefit {
  id: string;
  title: string;
  description: string;
  verifiedSource: string;
}

/**
 * Audited list of 6 benefits unlocked with a one-time $5.00 Chart Activation.
 * Verified strictly against actual server/client entitlement gates in the repository:
 *   - Chart Intelligence (`server/routes/intelligence.ts`, K01–K10, Q01–Q08, T01–T08)
 *   - Birth Chart / Vargas / Shadbala / KP (`components/app/BirthChartPage.tsx`, `ChartViewer.tsx`)
 *   - Vimshottari Dasha & Timing Radar (`server/routes/radar.ts`, `DashaTrackerPage.tsx`)
 *   - Life Portrait complimentary first "Life" chapter (`server/services/lifePortrait/entitlements.ts`)
 *   - Chart-grounded AI Consultations (`server/routes/chat.ts` — usage billed separately)
 *   - 21 interactive Mini-Apps (`server/services/miniAppsCatalog.ts`, `server/routes/apps.ts`)
 */
export const CHART_ACTIVATION_BENEFITS: readonly ChartActivationBenefit[] = [
  {
    id: 'chart_intelligence',
    title: 'Full Chart Intelligence Observatory',
    description:
      'Unlock multi-system K01–K10, Q01–Q08, and T01–T08 views across strengths, yogas, houses, and timing.',
    verifiedSource: 'server/routes/intelligence.ts',
  },
  {
    id: 'divisional_charts',
    title: 'Complete Vedic & Divisional Charts',
    description:
      'Explore D1–D60 vargas, Shadbala, Bhavabala, KP Sub-Lords, Ashtakavarga, and Jaimini placements.',
    verifiedSource: 'components/app/ChartViewer.tsx',
  },
  {
    id: 'dasha_timing',
    title: 'Vimshottari Dasha & Timing Radar',
    description:
      'Follow planetary periods, daily transit overlays, and horizon timing windows calibrated to this chart.',
    verifiedSource: 'server/routes/radar.ts',
  },
  {
    id: 'life_portrait_intro',
    title: 'Complimentary First Life Portrait Chapter',
    description:
      'Unlock your first “Life” chapter free (one per account); additional domain chapters use wallet balance.',
    verifiedSource: 'server/services/lifePortrait/entitlements.ts',
  },
  {
    id: 'ai_consultations',
    title: 'Chart-Grounded AI Consultations',
    description:
      'Ask the Vedic Astrologer and specialists using your verified chart context (usage billed separately).',
    verifiedSource: 'server/routes/chat.ts',
  },
  {
    id: 'mini_apps',
    title: 'All 21 Interactive Mini-Apps',
    description:
      'Run horoscopes, numerology, compatibility, and transit tools connected to your activated chart.',
    verifiedSource: 'server/services/miniAppsCatalog.ts',
  },
] as const;

export const SUBSTANTIVE_BIRTH_FIELDS = [
  'birth_date',
  'birth_time',
  'birth_city',
  'birth_state',
  'birth_country',
  'latitude',
  'longitude',
  'timezone_offset',
] as const;

export type SubstantiveBirthField = (typeof SUBSTANTIVE_BIRTH_FIELDS)[number];

export interface ChartEntitlementInput {
  is_activated?: boolean | null;
  has_chart_json?: boolean | null;
  chart_json?: unknown;
  preparation_status?: string | null;
}

export interface ChartEntitlementState {
  commercialStatus: ChartCommercialStatus;
  preparationStatus: ChartPreparationStatus;
  isActivated: boolean;
  canAccessChartIntelligence: boolean;
  canEditBirthDetails: boolean;
  requiresActivation: boolean;
}

export function normalizePreparationStatus(
  raw: string | null | undefined,
  fallback: { isActivated: boolean; hasChartData: boolean }
): ChartPreparationStatus {
  const val = String(raw || '').trim().toLowerCase();
  if (val === 'ready' || val === 'completed' || val === 'complete') return 'ready';
  if (val === 'preparing' || val === 'pending' || val === 'queued' || val === 'running') {
    return 'preparing';
  }
  if (val === 'failed' || val === 'error' || val === 'dead_letter') return 'failed';
  if (val === 'not_started' || val === 'idle') return 'not_started';
  if (fallback.isActivated) {
    return fallback.hasChartData ? 'ready' : 'preparing';
  }
  return 'not_started';
}

export function resolveChartEntitlementState(
  input: ChartEntitlementInput
): ChartEntitlementState {
  const isActivated = Boolean(input.is_activated);
  const hasChartData = Boolean(
    input.has_chart_json === true || (input.chart_json && typeof input.chart_json === 'object')
  );
  const preparationStatus = normalizePreparationStatus(input.preparation_status, {
    isActivated,
    hasChartData,
  });

  return {
    commercialStatus: isActivated ? 'activated' : 'saved',
    preparationStatus,
    isActivated,
    canAccessChartIntelligence: isActivated,
    canEditBirthDetails: !isActivated,
    requiresActivation: !isActivated,
  };
}

function normalizeTimeForCompare(raw: unknown): string {
  const s = String(raw ?? '').trim();
  if (!s) return '';
  if (/^\d{2}:\d{2}$/.test(s)) return `${s}:00`;
  return s;
}

function normalizeTextForCompare(raw: unknown): string {
  return String(raw ?? '').trim().toLowerCase();
}

function normalizeNumberForCompare(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === '') return null;
  const n = typeof raw === 'number' ? raw : Number(raw);
  return Number.isFinite(n) ? Number(n.toFixed(6)) : null;
}

/**
 * Checks whether a PATCH request attempts to alter any substantive birth detail
 * compared to the currently persisted profile row.
 *
 * Returns the list of field names that actually changed.
 * Unchanged echoed values are NOT flagged, so safe metadata edits (name, short_name,
 * is_default, tags, current location) always succeed even if a form sends existing fields.
 */
export function detectSubstantiveBirthDetailChanges(
  patchBody: Record<string, unknown>,
  existing: Record<string, unknown>
): SubstantiveBirthField[] {
  const changed: SubstantiveBirthField[] = [];

  for (const field of SUBSTANTIVE_BIRTH_FIELDS) {
    if (!Object.prototype.hasOwnProperty.call(patchBody, field)) continue;
    const incomingVal = patchBody[field];
    if (incomingVal === undefined) continue;

    if (field === 'birth_time') {
      if (incomingVal === null || incomingVal === '') continue;
      if (
        normalizeTimeForCompare(incomingVal) !== normalizeTimeForCompare(existing[field])
      ) {
        changed.push(field);
      }
      continue;
    }

    if (field === 'birth_date') {
      if (incomingVal === null || incomingVal === '') continue;
      if (
        normalizeTextForCompare(incomingVal) !== normalizeTextForCompare(existing[field])
      ) {
        changed.push(field);
      }
      continue;
    }

    if (field === 'latitude' || field === 'longitude' || field === 'timezone_offset') {
      const nextNum = normalizeNumberForCompare(incomingVal);
      const prevNum = normalizeNumberForCompare(existing[field]);
      if (nextNum === null && prevNum === null) continue;
      if (nextNum !== prevNum) {
        changed.push(field);
      }
      continue;
    }

    // birth_city, birth_state, birth_country
    if (
      normalizeTextForCompare(incomingVal) !== normalizeTextForCompare(existing[field])
    ) {
      changed.push(field);
    }
  }

  return changed;
}
