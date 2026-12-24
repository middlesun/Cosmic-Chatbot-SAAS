import type {
  ConsultationDeliverable,
  CreditPackPricingLike,
  IntakeFieldSpec,
} from '../../lib/instantClaritySchema';

export interface InstantClarityTopicDTO {
  id?: string;
  slug: string;
  name: string;
  shortDescription: string | null;
  colorToken: string;
  accentHex: string;
  tintBgHex: string;
  borderHex: string;
  textHex: string;
  sortOrder: number;
  isDefault: boolean;
  defaultProductSlug: string | null;
  maxVisibleQuestions: number;
}

export interface InstantClarityProductDTO {
  id: string;
  slug: string;
  name: string;
  topicId: string | null;
  topicSlug: string | null;
  topicName: string | null;
  customerQuestion: string;
  altQuestions: string[];
  shortDescription: string;
  isFeatured: boolean;
  isCustomOrderTemplate: boolean;
  requiresSynastry: boolean;
  aboutMarkdown: string;
  deliverables: ConsultationDeliverable[];
  methodologyMarkdown: string;
  artworkUrl: string | null;
  intakeSchema: IntakeFieldSpec[];
  importantNoteMarkdown: string | null;
  complementarySlugs: string[];
  priceCredits: number;
  deliveryCopy: string | null;
  estimatedDurationLabel: string | null;
  sortOrder: number;
  searchTags?: string[];
  groupLabel?: string | null;
}

export interface InstantClarityCustomPricingDTO {
  singleChartCredits: number;
  dualChartCredits: number;
}

export interface InstantClarityCatalogResponse {
  topics: InstantClarityTopicDTO[];
  defaultSelection: {
    topicSlug: string | null;
    productSlug: string | null;
  };
  products: InstantClarityProductDTO[];
  creditPacksSummary: CreditPackPricingLike[];
  customPricing?: InstantClarityCustomPricingDTO;
  fetchedAt: string;
}

export interface CommercialMatchSuggestionDTO {
  slug: string;
  name: string;
  topicSlug: string | null;
  customerQuestion: string;
  priceCredits: number;
  requiresSynastry: boolean;
  relevanceReason: string;
}

export interface OrderEtaDTO {
  elapsedMs: number;
  estimatedRemainingMs: number | null;
  estimatedTotalMedianMs: number | null;
  estimatedTotalLowMs: number | null;
  estimatedTotalHighMs: number | null;
  sampleSize: number;
  cohort: 'product_strategy_model' | 'product' | 'strategy_model' | 'global' | 'preliminary';
  isPreliminary: boolean;
  isExtendedProcessing: boolean;
  extendedThresholdMs: number;
  label: string | null;
  serverTime: string;
}

export interface UserOrderLightDTO {
  id: string;
  batch_id?: string | null;
  report_catalog_id: string;
  product_slug?: string | null;
  product_name?: string;
  profile_id: string;
  profile_name?: string;
  partner_profile_id?: string | null;
  partner_profile_name?: string | null;
  status: string;
  pdf_status?: string | null;
  progress_step?: string | null;
  credits_charged: number;
  refunded_at?: string | null;
  created_at: string;
  completed_at?: string | null;
  linked_conversation_id?: string | null;
  custom_question_text?: string | null;
}

export interface ConsultationTrayItem {
  localId: string;
  productSlug: string;
  productId: string;
  name: string;
  topicName: string | null;
  customerQuestion: string;
  priceCredits: number;
  requiresSynastry: boolean;
  userContext: string;
  intakeAnswers: Record<string, string | number | boolean>;
  partnerProfileId: string;
}

export interface SimpleProfileOption {
  id: string;
  name: string;
  short_name?: string | null;
  is_default?: boolean;
  birth_date?: string | null;
  birth_time?: string | null;
  birth_city?: string | null;
  birth_state?: string | null;
  birth_country?: string | null;
  is_activated?: boolean;
}
