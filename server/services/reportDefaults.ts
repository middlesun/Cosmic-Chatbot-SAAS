import { getSupabaseAdmin } from '../lib/supabaseAdmin';

export interface ReportPromptStep {
  stepNumber: number;
  title: string;
  instruction: string;
  promptSlugs?: string[];
  recipeSlug?: string | null;
  modelId?: string | null;
}

export interface DefaultReportSeed {
  slug: string;
  name: string;
  category: string;
  short_description: string;
  long_description: string;
  price_credits: number;
  sort_order: number;
  prompt_chain_json: ReportPromptStep[];
}

export const DEFAULT_REPORT_CATALOG: DefaultReportSeed[] = [];

let seededCatalogOnce = false;

/**
 * Legacy classic Deep Research report seeding is retired.
 * The unified Instant Clarity starter catalogue (`server/services/instantClarityDefaults.ts`)
 * is now the sole fresh-install seed source for `public.report_catalog`.
 * Historical rows in existing databases are deactivated (never deleted) via SQL migration.
 */
export async function ensureReportCatalogSeeded(): Promise<void> {
  if (seededCatalogOnce) return;
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) return;
  seededCatalogOnce = true;
}
