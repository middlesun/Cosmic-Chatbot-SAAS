/**
 * Chart Intelligence (DEV08-B) — Access & Epistemic Governance Policy
 *
 * Pure TypeScript / Web-standard module (zero Node built-ins; Cloudflare Workers safe).
 */

import {
  classifyChartIntelligenceOutput,
  type ClassifyChartIntelligenceOutputInput,
} from '../analyticalKernel/dev08aGovernanceRegistry';
import type {
  ChartIntelligenceAccessPolicy,
  ChartIntelligenceSliceKey,
  EpistemicEnvelope,
} from './types';
import { ADMIN_ONLY_SLICE_KEYS } from './types';

export interface PolicyUserShape {
  id: string;
  tier?: string | null;
  is_admin?: boolean | null;
  account_status?: string | null;
}

/**
 * Central entitlement policy for Chart Intelligence.
 * Currently enables full workspace access for all authenticated active users,
 * structured for clean tier/credit gating later without route refactoring.
 */
export function resolveChartIntelligenceAccess(
  appUser: PolicyUserShape | null | undefined
): ChartIntelligenceAccessPolicy {
  if (!appUser || appUser.account_status === 'suspended') {
    return {
      allowed: false,
      mode: 'restricted',
      allowLaboratory: false,
      reason: 'Account is unavailable or suspended.',
    };
  }

  return {
    allowed: true,
    mode: 'full',
    allowLaboratory: Boolean(appUser.is_admin),
    reason: null,
  };
}

/**
 * Server-side Laboratory Mode gate. Never trusts client flags for non-admin users.
 */
export function assertAdminLaboratoryAccess(
  appUser: PolicyUserShape | null | undefined,
  requestedLabMode: boolean
): boolean {
  return Boolean(appUser?.is_admin) && requestedLabMode === true;
}

export function isAdminOnlySlice(sliceKey: ChartIntelligenceSliceKey): boolean {
  return ADMIN_ONLY_SLICE_KEYS.has(sliceKey);
}

export function wrapWithEpistemicEnvelope(
  input: ClassifyChartIntelligenceOutputInput,
  options?: {
    conventionTags?: string[];
    caveats?: string[];
  }
): EpistemicEnvelope {
  const classified = classifyChartIntelligenceOutput(input);
  return {
    category: classified.category,
    displayLabel: classified.spec.displayLabel,
    consumerAllowed: classified.spec.consumerAllowed,
    requiresDisclosure: classified.spec.requiresDisclosure,
    epistemicReasons: classified.epistemicReasons,
    conventionTags: options?.conventionTags ? [...options.conventionTags] : [],
    caveats: options?.caveats ? [...options.caveats] : [],
  };
}
