import type {
  ConsultationAuthorChartAccessLike,
  ConsultationAuthorPaletteLike,
  ConsultationCiConfig,
  ConsultationDeliverable,
  CreditPackPricingLike,
  EditorialColorToken,
  InstantClarityGlobalSettings,
  IntakeFieldSpec,
  InternalProfileTier,
  ReportOrderCheckpointInventory,
  ReportOrderCostDisplayState,
  ReportOrderLifecycleState,
  ReportOrderReconciliationSummary,
  VerificationConfig,
} from '../../../lib/instantClaritySchema';
import type { AdminReportRecord, ReportStepDraft } from '../AdminReportsManager';

export interface AdminInstantClarityTopic {
  id: string;
  slug: string;
  name: string;
  short_description?: string | null;
  color_token: EditorialColorToken;
  accent_hex?: string | null;
  tint_bg_hex?: string | null;
  sort_order: number;
  is_active: boolean;
  is_default: boolean;
  default_product_slug?: string | null;
  max_visible_questions: number;
  product_count?: number;
  active_product_count?: number;
}

export interface PromptReadinessComponentSummary {
  role:
    | 'master_prompt'
    | 'general_modifier'
    | 'comprehensive_modifier'
    | 'temporal_modifier'
    | 'output_format'
    | 'specialist_modifier';
  slug: string;
  required: boolean;
  status: 'found' | 'missing' | 'empty' | 'unavailable';
  charCount: number;
}

export interface PromptReadinessSummary {
  ready: boolean;
  checkedAt: string;
  missingSlugs: string[];
  emptySlugs: string[];
  unavailableSlugs: string[];
  components: PromptReadinessComponentSummary[];
  auditUnavailable?: boolean;
}

export interface AdminInstantClarityProduct extends AdminReportRecord {
  topic_id?: string | null;
  customer_question?: string | null;
  alt_questions_json?: string[] | null;
  is_featured?: boolean | null;
  is_custom_order_template?: boolean | null;
  requires_synastry?: boolean | null;
  about_markdown?: string | null;
  deliverables_json?: ConsultationDeliverable[] | null;
  methodology_markdown?: string | null;
  artwork_url?: string | null;
  intake_schema_json?: IntakeFieldSpec[] | null;
  important_note_markdown?: string | null;
  complementary_slugs_json?: string[] | null;
  internal_profile_tier?: InternalProfileTier | null;
  ci_config_json?: Partial<ConsultationCiConfig> | null;
  verification_config_json?: Partial<VerificationConfig> | null;
  source_playbook_ids_json?: string[] | null;
  delivery_copy?: string | null;
  estimated_duration_label?: string | null;
  author_companion_id?: string | null;
  prompt_chain_json: ReportStepDraft[];
  promptReadiness?: PromptReadinessSummary | null;
}

export interface AdminAuthorCandidate {
  id: string;
  slug: string;
  name: string;
  primary_expertise: string;
  card_subtitle?: string | null;
  avatar_url: string | null;
  monogram_palette?: ConsultationAuthorPaletteLike | null;
  is_active: boolean;
  chart_access: ConsultationAuthorChartAccessLike;
}

export interface PlaybookStarterMeta {
  id: string;
  domain: string;
  title: string;
  shortLabel: string;
  clarifyIfMissing: string[];
  nextHops: string[];
  requiredVargas: string[];
  requiredHouses: number[];
  requiredKpCusps: number[];
  requiredKarakas: string[];
  requiresTimingStack: boolean;
  requiresSynastry: boolean;
}

export interface AdminOrderListItem {
  id: string;
  user_id: string;
  batch_id: string | null;
  report_catalog_id: string;
  product_name: string;
  product_slug: string | null;
  profile_id: string;
  profile_name: string;
  partner_profile_id: string | null;
  partner_profile_name: string | null;
  astrology_mode: string;
  status: string;
  lifecycle_state?: ReportOrderLifecycleState;
  is_stale?: boolean;
  stale_reason?: string | null;
  cost_display_state?: ReportOrderCostDisplayState;
  cost_is_partial?: boolean;
  recovery_hold?: boolean;
  recovery_hold_reason?: string | null;
  charge_tx_id?: string | null;
  refund_tx_id?: string | null;
  stage_key?: string | null;
  last_progress_at?: string | null;
  pdf_status: string;
  progress_step: string | null;
  attempt_count: number;
  max_attempts: number;
  lease_expires_at: string | null;
  credits_charged: number;
  is_test_order?: boolean;
  generation_cost_usd: number | null;
  generation_tokens_json: {
    promptTokens?: number;
    completionTokens?: number;
    totalTokens?: number;
    synthesisPasses?: number;
    verificationCalls?: number;
  } | null;
  verification_summary: {
    passed: boolean;
    autoCorrected: boolean;
    defectsCount: number;
    remainingDefectsCount: number;
  } | null;
  refunded_at: string | null;
  error_message: string | null;
  linked_conversation_id: string | null;
  created_at: string;
  completed_at: string | null;
}

export interface AdminOrderDetail extends Record<string, unknown> {
  id: string;
  status: string;
  lifecycle_state?: ReportOrderLifecycleState;
  is_stale?: boolean;
  stale_reason?: string | null;
  cost_display_state?: ReportOrderCostDisplayState;
  cost_is_partial?: boolean;
  recovery_hold?: boolean;
  recovery_hold_reason?: string | null;
  recovery_hold_at?: string | null;
  charge_tx_id?: string | null;
  charge_reference_id?: string | null;
  refund_tx_id?: string | null;
  stage_key?: string | null;
  stage_started_at?: string | null;
  last_progress_at?: string | null;
  queued_at?: string | null;
  dispatched_at?: string | null;
  checkpoint_inventory?: ReportOrderCheckpointInventory | null;
  reconciliation?: ReportOrderReconciliationSummary | null;
  pdf_status: string;
  credits_charged: number;
  is_test_order?: boolean;
  generation_cost_usd: number | null;
  generation_tokens_json: Record<string, unknown> | null;
  verification_json: {
    passed?: boolean;
    autoCorrected?: boolean;
    autoCorrectPasses?: number;
    checksRun?: string[];
    defectsFound?: Array<{ code: string; severity: string; message: string; excerpt?: string; deliverableId?: string }>;
    remainingDefects?: Array<{ code: string; severity: string; message: string }>;
    deliverablesCovered?: string[];
    deliverablesMissing?: string[];
    verifiedAt?: string;
  } | null;
  step_metadata?: Array<{ stepNumber: number; title: string; charLength: number; completedAt: string | null }>;
  refunded_at?: string | null;
  error_message?: string | null;
  lease_owner?: string | null;
  lease_expires_at?: string | null;
  last_heartbeat_at?: string | null;
  custom_question_text?: string | null;
  custom_scope_accepted_at?: string | null;
}

export interface FunnelAnalyticsPayload {
  windowDays: number;
  sinceIso: string;
  funnelCounts: Record<string, number>;
  totals: {
    ordersCount: number;
    completedOrders: number;
    totalCreditsEarned: number;
    totalGenerationCostUsd: number;
    followupChatConversionRate: number | null;
  };
  abandonmentBreakdown: Array<{ step: string; count: number }>;
  topIntentTags: Array<{ tag: string; count: number }>;
  topTopics: Array<{ slug: string; clicks: number }>;
  productMetrics: Array<{
    slug: string;
    name: string;
    previews: number;
    salesExpanded: number;
    personaliseStarts: number;
    purchases: number;
    creditsEarned: number;
    generationCostUsd: number;
    followupChats: number;
    refundedCount: number;
    previewToPurchaseRate: number | null;
  }>;
}

export type CreditPackLike = CreditPackPricingLike;

export interface ResolvedPromptRef {
  slug: string;
  exists: boolean;
  display_name: string | null;
  category: string | null;
  version: number | null;
  is_active: boolean | null;
  updated_at: string | null;
}

export interface InstantClaritySettingsPayload {
  settings: InstantClarityGlobalSettings;
  resolvedPrompts: Record<string, ResolvedPromptRef>;
  defaults?: InstantClarityGlobalSettings;
}

export interface ReportOrderTraceMetadata {
  id: string;
  report_order_id: string;
  schema_version: string;
  final_status: string;
  is_final?: boolean;
  attempt_number?: number;
  error_code: string | null;
  retention_expires_at: string | null;
  captured_at: string;
  updated_at?: string | null;
  is_fallback?: boolean;
}
