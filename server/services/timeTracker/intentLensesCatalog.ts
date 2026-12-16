/**
 * Time Tracker — Declarative Intent Lenses Catalog (Checkpoint 2)
 *
 * Pure TypeScript / Web-standard module (ZERO `node:*` imports; Cloudflare Workers safe).
 * Maps everyday user intents to canonical K08 domains, T07 EPR/APR modes,
 * classical houses/significators, and mandatory practical safety guardrails.
 */

import type {
  IntentLensCatalogItem,
  IntentLensId,
  K08KernelDomainId,
  TimeTrackerDomainId,
} from '../../../lib/timeTrackerTypes';

export const INTENT_LENSES_CATALOG: readonly IntentLensCatalogItem[] = Object.freeze([
  {
    id: 'all',
    label: 'All Areas',
    shortLabel: 'All Areas',
    relevantDomains: ['career', 'wealth', 'relationships', 'wellbeing'],
    k08DomainIds: ['career', 'wealth', 'relationships', 'family'],
    primaryK08DomainId: 'career',
    relevantHouses: [1, 2, 4, 5, 7, 10, 11],
    significators: ['Sun', 'Moon', 'Jupiter', 'Saturn'],
    t07PrimaryMode: 'dual',
    plainFocus: 'Balanced overview across daily priorities, active Dasha currents, and planetary transits.',
    practicalGuardrails: {
      urgent_action_takes_precedence: true,
      medicalOrLegalWarning: null,
      note: 'Practical safety, medical care, legal obligations, and real deadlines always override timing windows.',
    },
  },
  {
    id: 'job',
    label: 'Finding a Job / Career Move',
    shortLabel: 'Career Move',
    relevantDomains: ['career', 'service', 'wealth'],
    k08DomainIds: ['career', 'social_influence', 'wealth'],
    primaryK08DomainId: 'career',
    relevantHouses: [10, 6, 11, 2],
    significators: ['Saturn', 'Sun', 'Mercury', 'Jupiter'],
    t07PrimaryMode: 'dual',
    plainFocus: 'Tracks 6th/10th/11th house traction for interviews, role transitions, and steady outreach.',
    practicalGuardrails: {
      urgent_action_takes_precedence: true,
      medicalOrLegalWarning: null,
      note: 'Never delay an interview, application deadline, or contract offer solely for a later Muhurta slot.',
    },
  },
  {
    id: 'business',
    label: 'Business & Product Launch',
    shortLabel: 'Business Launch',
    relevantDomains: ['career', 'wealth', 'creativity'],
    k08DomainIds: ['career', 'wealth', 'creativity'],
    primaryK08DomainId: 'wealth',
    relevantHouses: [10, 11, 7, 3],
    significators: ['Mercury', 'Mars', 'Jupiter', 'Venus'],
    t07PrimaryMode: 'deliberate_action_APR',
    plainFocus: 'Highlights initiative corridors, client/partner readiness, and constraint periods to hedge around.',
    practicalGuardrails: {
      urgent_action_takes_precedence: true,
      medicalOrLegalWarning: null,
      note: 'Operational readiness, runway, and compliance milestones remain the deciding criteria.',
    },
  },
  {
    id: 'marriage',
    label: 'Marriage & Love',
    shortLabel: 'Love & Marriage',
    relevantDomains: ['relationships', 'home', 'wellbeing'],
    k08DomainIds: ['relationships', 'family'],
    primaryK08DomainId: 'relationships',
    relevantHouses: [7, 5, 4, 2],
    significators: ['Venus', 'Jupiter', 'Moon'],
    t07PrimaryMode: 'event_reception_EPR',
    plainFocus: 'Examines Venus/Jupiter/7th-house receptivity alongside emotional dialogue and family harmony.',
    practicalGuardrails: {
      urgent_action_takes_precedence: true,
      medicalOrLegalWarning: null,
      note: 'Mutual consent, respect, and emotional safety always supersede symbolic compatibility notes.',
    },
  },
  {
    id: 'money',
    label: 'Money & Finances',
    shortLabel: 'Finances',
    relevantDomains: ['wealth', 'career', 'service'],
    k08DomainIds: ['wealth', 'career'],
    primaryK08DomainId: 'wealth',
    relevantHouses: [2, 11, 5, 8],
    significators: ['Jupiter', 'Venus', 'Mercury', 'Saturn'],
    t07PrimaryMode: 'dual',
    plainFocus: 'Separates inflow opportunity (2/11) from leakage or debt pressure (6/8/12) without net averaging.',
    practicalGuardrails: {
      urgent_action_takes_precedence: true,
      medicalOrLegalWarning: 'Not financial advice or a guaranteed return projection.',
      note: 'Consult qualified financial advisors and honour tax/debt due dates regardless of transit cycles.',
    },
  },
  {
    id: 'conversations',
    label: 'Important Conversations & Negotiation',
    shortLabel: 'Conversations',
    relevantDomains: ['relationships', 'creativity', 'career'],
    k08DomainIds: ['relationships', 'social_influence', 'creativity'],
    primaryK08DomainId: 'relationships',
    relevantHouses: [2, 3, 7, 11],
    significators: ['Mercury', 'Moon', 'Venus'],
    t07PrimaryMode: 'deliberate_action_APR',
    plainFocus: 'Monitors Mercury, Moon clarity, and intraday planetary Horas suited for calm alignment.',
    practicalGuardrails: {
      urgent_action_takes_precedence: true,
      medicalOrLegalWarning: null,
      note: 'Respond promptly to urgent interpersonal or professional requests rather than postponing arbitrarily.',
    },
  },
  {
    id: 'legal',
    label: 'Legal Matters & Contracts',
    shortLabel: 'Legal & Contracts',
    relevantDomains: ['service', 'wealth', 'career'],
    k08DomainIds: ['social_influence', 'wealth', 'career'],
    primaryK08DomainId: 'social_influence',
    relevantHouses: [6, 9, 10, 7],
    significators: ['Saturn', 'Jupiter', 'Mercury', 'Mars'],
    t07PrimaryMode: 'deliberate_action_APR',
    plainFocus: 'Flags due-diligence phases, Saturn/6th-house scrutiny, and documentation clarity windows.',
    practicalGuardrails: {
      urgent_action_takes_precedence: true,
      medicalOrLegalWarning: 'Not legal counsel. Mandatory statutory or court deadlines strictly govern action.',
      note: 'Never miss a legal filing, signature deadline, or regulatory window waiting for an astrological period.',
    },
  },
  {
    id: 'travel',
    label: 'Travel & Relocation',
    shortLabel: 'Travel & Home',
    relevantDomains: ['home', 'spiritual', 'wellbeing'],
    k08DomainIds: ['residence', 'family', 'spirituality'],
    primaryK08DomainId: 'residence',
    relevantHouses: [4, 9, 12, 3],
    significators: ['Moon', 'Rahu', 'Jupiter', 'Mars'],
    t07PrimaryMode: 'dual',
    plainFocus: 'Tracks 3rd/4th/9th/12th house movement corridors, property decisions, and relocation pacing.',
    practicalGuardrails: {
      urgent_action_takes_precedence: true,
      medicalOrLegalWarning: null,
      note: 'Travel safety, visas, weather advisories, and emergency logistics take absolute precedence.',
    },
  },
  {
    id: 'difficult_phase',
    label: 'Navigating a Difficult Phase',
    shortLabel: 'Difficult Phase',
    relevantDomains: ['wellbeing', 'spiritual', 'service'],
    k08DomainIds: ['family', 'spirituality', 'residence'],
    primaryK08DomainId: 'spirituality',
    relevantHouses: [1, 6, 8, 12, 4],
    significators: ['Saturn', 'Moon', 'Ketu', 'Jupiter'],
    t07PrimaryMode: 'deliberate_action_APR',
    plainFocus: 'Maps when testing transits ease, highlights alternative routes, and keeps focus grounded without fear.',
    practicalGuardrails: {
      urgent_action_takes_precedence: true,
      medicalOrLegalWarning: 'Not medical, psychological, or crisis care.',
      note: 'Seek qualified human medical, legal, or emotional support immediately when real-world needs arise.',
    },
  },
]);

const VALID_INTENT_IDS = new Set<IntentLensId>(INTENT_LENSES_CATALOG.map((item) => item.id));

export function isValidIntentLensId(val: unknown): val is IntentLensId {
  return typeof val === 'string' && VALID_INTENT_IDS.has(val as IntentLensId);
}

export function resolveIntentLens(lensId?: string | null): IntentLensCatalogItem {
  const normalized = String(lensId || 'all').trim() as IntentLensId;
  return INTENT_LENSES_CATALOG.find((item) => item.id === normalized) || INTENT_LENSES_CATALOG[0];
}

export const TIME_TRACKER_TO_K08_DOMAIN: Readonly<Record<TimeTrackerDomainId, K08KernelDomainId>> =
  Object.freeze({
    career: 'career',
    wealth: 'wealth',
    relationships: 'relationships',
    wellbeing: 'family',
    learning: 'education',
    home: 'residence',
    creativity: 'creativity',
    service: 'social_influence',
    spiritual: 'spirituality',
  });

export const K08_TO_TIME_TRACKER_DOMAIN: Readonly<Record<K08KernelDomainId, TimeTrackerDomainId>> =
  Object.freeze({
    career: 'career',
    wealth: 'wealth',
    relationships: 'relationships',
    family: 'wellbeing',
    education: 'learning',
    residence: 'home',
    creativity: 'creativity',
    social_influence: 'service',
    spirituality: 'spiritual',
  });

export function resolveTargetK08DomainForLens(
  lensId?: string | null,
  explicitDomainId?: string | null
): K08KernelDomainId {
  if (explicitDomainId) {
    const asK08 = Object.values(TIME_TRACKER_TO_K08_DOMAIN);
    if ((asK08 as string[]).includes(explicitDomainId)) {
      return explicitDomainId as K08KernelDomainId;
    }
    if (explicitDomainId in TIME_TRACKER_TO_K08_DOMAIN) {
      return TIME_TRACKER_TO_K08_DOMAIN[explicitDomainId as TimeTrackerDomainId];
    }
  }
  return resolveIntentLens(lensId).primaryK08DomainId;
}
