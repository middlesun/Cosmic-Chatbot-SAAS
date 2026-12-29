/**
 * CosmicCouncil Design Governance Registry — Single Shared Contract
 *
 * Pure TypeScript module (zero node:* imports) shared by:
 * - Design Control Centre (`/app/admin/design-system` + DEV-only `/app/dev/design-studio`)
 * - Server persistence (`platform_settings` key: `design_governance_registry`)
 * - Repository snapshot (`docs/design-governance.json`) & static/browser linters
 */

export type DesignSectionKey =
  | 'foundations'
  | 'components'
  | 'patterns'
  | 'pages'
  | 'approvals'
  | 'history';

export type ReviewPriorityTier = 1 | 2 | 3 | 4 | 5 | 6;

export const REVIEW_PRIORITY_LABELS: Record<ReviewPriorityTier, { title: string; subtitle: string }> = {
  1: { title: 'Visual Foundations', subtitle: 'Palette, typography, surfaces, orbs & spacing rhythm' },
  2: { title: 'High-Reuse Shared Components', subtitle: 'Buttons, selectors, tabs, cards, inputs & overlays' },
  3: { title: 'Responsive Composition Patterns', subtitle: 'Mobile & desktop headers, grids, rails & density' },
  4: { title: 'Composite Interaction Patterns', subtitle: 'Composer, fact grids, app tiles, media drawers & navigation' },
  5: { title: 'Specialised Domain Components', subtitle: 'Charts, timelines, tarot spreads, observatory modes' },
  6: { title: 'Individual Page Compositions', subtitle: 'End-to-end mobile (390px) & desktop (1440px) page review' },
};

export type OriginClassification =
  | 'previously_approved'
  | 'needs_confirmation'
  | 'unreviewed'
  | 'proposed_standard'
  | 'specialised_variant';

export type ApprovalStatus =
  | 'approved'
  | 'needs_confirmation'
  | 'unreviewed'
  | 'proposed'
  | 'revision_requested'
  | 'rejected'
  | 'superseded';

export type ImplementationStatus =
  | 'implemented'
  | 'partial'
  | 'legacy_mixed'
  | 'not_started'
  | 'specialised';

export type VerificationStatus =
  | 'unverified'
  | 'static_pass'
  | 'browser_verified_mobile'
  | 'browser_verified_desktop'
  | 'browser_verified_both';

export type SyncState =
  | 'synced'
  | 'db_ahead'
  | 'repo_ahead'
  | 'diverged'
  | 'local_draft';

export interface DesignVariantSpec {
  id: string;
  label: string;
  kind: 'existing' | 'proposed' | 'specialised';
  summary: string;
  sourceFile?: string;
}

export interface DesignGovernanceItem {
  id: string;
  familyId: string;
  section: Exclude<DesignSectionKey, 'approvals' | 'history'>;
  priority: ReviewPriorityTier;
  title: string;
  summary: string;
  rationale: string;
  mobileGuidance: string;
  desktopGuidance: string;
  classification: OriginClassification;
  designRevision: number;
  reviewedRevision: number | null;
  approvalStatus: ApprovalStatus;
  implementationStatus: ImplementationStatus;
  verificationStatus: VerificationStatus;
  selectedVariantId?: string | null;
  variants: DesignVariantSpec[];
  ruleIds: string[];
  lintRuleKey?: string | null;
  affectedPages: string[];
  sourceFiles: string[];
  consumerCount: number;
  consumerFiles: string[];
  previewKey: string;
  openIssues?: string[];
  historicalBasis?: string;
  routePath?: string;
  screenshotSlug?: string;
  reviewerFeedback?: string;
  reviewedBy?: string | null;
  reviewedAt?: string | null;
}

export interface DesignFamilyMeta {
  id: string;
  title: string;
  priority: ReviewPriorityTier;
  section: Exclude<DesignSectionKey, 'approvals' | 'history'>;
  summary: string;
  downstreamImpact: 'critical' | 'high' | 'medium' | 'scoped';
}

export interface DesignDecisionRecord {
  id: string;
  batchId?: string;
  itemId: string;
  familyId: string;
  previousStatus: ApprovalStatus;
  newStatus: ApprovalStatus;
  reviewedRevision: number;
  selectedVariantId?: string | null;
  feedback: string;
  actor: string;
  timestamp: string;
  registryVersion: number;
  source: 'db' | 'local_dev' | 'repo_seed';
}

export interface DesignGovernanceRegistry {
  schemaVersion: 1;
  registryVersion: number;
  updatedAt: string;
  updatedBy: string;
  checksum: string;
  families: DesignFamilyMeta[];
  items: DesignGovernanceItem[];
  decisionHistory: DesignDecisionRecord[];
}

export interface GovernanceEnvelope {
  registry: DesignGovernanceRegistry;
  syncState: SyncState;
  storageSource: 'platform_settings' | 'repo_file' | 'local_draft' | 'seed';
  dbVersion: number | null;
  repoVersion: number;
  dbChecksum: string | null;
  repoChecksum: string;
  driftDetails: string | null;
  supabaseAvailable: boolean;
  devRepoWriteAllowed: boolean;
}

export interface DecisionSubmission {
  itemIds: string[];
  decision: 'approved' | 'rejected' | 'revision_requested' | 'needs_confirmation';
  feedback: string;
  selectedVariantId?: string | null;
  expectedVersion: number;
  reviewedRevisions?: Record<string, number>;
  familyBatchLabel?: string;
}

/** Deterministic lightweight FNV-1a hex checksum (works in browser & Node with zero deps) */
export function computeRegistryChecksum(
  registry: Pick<DesignGovernanceRegistry, 'items' | 'decisionHistory'>
): string {
  const canonical = JSON.stringify({
    items: registry.items.map((it) => ({
      id: it.id,
      r: it.designRevision,
      rr: it.reviewedRevision,
      a: it.approvalStatus,
      i: it.implementationStatus,
      v: it.verificationStatus,
      sv: it.selectedVariantId || null,
      fb: it.reviewerFeedback || '',
    })),
    historyCount: registry.decisionHistory.length,
    lastDecision: registry.decisionHistory[0]?.id || null,
  });
  let h = 2166136261;
  for (let i = 0; i < canonical.length; i++) {
    h ^= canonical.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export function isDecisionStale(item: DesignGovernanceItem): boolean {
  if (item.approvalStatus !== 'approved') return false;
  if (item.reviewedRevision === null) return false;
  return item.reviewedRevision < item.designRevision;
}

export function computeSyncState(params: {
  dbVersion: number | null;
  dbChecksum: string | null;
  repoVersion: number;
  repoChecksum: string;
  localDraft?: boolean;
}): { syncState: SyncState; driftDetails: string | null } {
  if (params.localDraft) {
    return {
      syncState: 'local_draft',
      driftDetails: 'Draft stored locally until synchronised to repository or database.',
    };
  }
  if (params.dbVersion === null) {
    return {
      syncState: 'synced',
      driftDetails: null,
    };
  }
  if (params.dbChecksum === params.repoChecksum && params.dbVersion === params.repoVersion) {
    return { syncState: 'synced', driftDetails: null };
  }
  if (params.dbVersion > params.repoVersion) {
    return {
      syncState: 'db_ahead',
      driftDetails: `Database registry (v${params.dbVersion}) is ahead of repository snapshot (v${params.repoVersion}). Sync snapshot so automated checks and future tasks use your latest approvals.`,
    };
  }
  if (params.repoVersion > params.dbVersion) {
    return {
      syncState: 'repo_ahead',
      driftDetails: `Repository snapshot (v${params.repoVersion}) is ahead of database registry (v${params.dbVersion}). Review differences before overwriting.`,
    };
  }
  return {
    syncState: 'diverged',
    driftDetails: `Database and repository are both at v${params.dbVersion} with different checksums (${params.dbChecksum} vs ${params.repoChecksum}). Export or reconcile before overwriting.`,
  };
}

export function applyDecisionBatch(params: {
  current: DesignGovernanceRegistry;
  submission: DecisionSubmission;
  actor: string;
  source: 'db' | 'local_dev';
}): { ok: true; next: DesignGovernanceRegistry; updatedCount: number } | { ok: false; code: string; message: string } {
  const { current, submission, actor, source } = params;

  if (submission.expectedVersion !== current.registryVersion) {
    return {
      ok: false,
      code: 'VERSION_CONFLICT',
      message: `Stale registry version (expected v${submission.expectedVersion}, current v${current.registryVersion}). Refresh before saving so newer decisions are never overwritten.`,
    };
  }

  const targetIds = new Set(submission.itemIds.filter(Boolean));
  if (targetIds.size === 0) {
    return { ok: false, code: 'EMPTY_SELECTION', message: 'Select at least one design item or family.' };
  }

  // Check if any item's design revision moved since the reviewer opened it
  if (submission.reviewedRevisions) {
    for (const id of targetIds) {
      const existing = current.items.find((it) => it.id === id);
      const seenRev = submission.reviewedRevisions[id];
      if (existing && typeof seenRev === 'number' && seenRev !== existing.designRevision) {
        return {
          ok: false,
          code: 'STALE_REVISION',
          message: `"${existing.title}" changed to design revision v${existing.designRevision} since you opened it (reviewed v${seenRev}). Reload and review the latest version first.`,
        };
      }
    }
  }

  const now = new Date().toISOString();
  const nextVersion = current.registryVersion + 1;
  const batchId = targetIds.size > 1 ? `batch-${nextVersion}-${Date.now().toString(36)}` : undefined;
  const trimmedFeedback = (submission.feedback || '').trim();
  const newDecisions: DesignDecisionRecord[] = [];
  let updatedCount = 0;

  const nextItems = current.items.map((item) => {
    if (!targetIds.has(item.id)) return item;
    updatedCount += 1;
    const prevStatus = item.approvalStatus;
    const decisionId = `dec-${nextVersion}-${item.id}-${Date.now().toString(36)}`;
    const record: DesignDecisionRecord = {
      id: decisionId,
      ...(batchId ? { batchId } : {}),
      itemId: item.id,
      familyId: item.familyId,
      previousStatus: prevStatus,
      newStatus: submission.decision,
      reviewedRevision: item.designRevision,
      selectedVariantId:
        submission.selectedVariantId && item.variants.some((v) => v.id === submission.selectedVariantId)
          ? submission.selectedVariantId
          : item.selectedVariantId || null,
      feedback: trimmedFeedback || (submission.familyBatchLabel ? `Family batch: ${submission.familyBatchLabel}` : ''),
      actor,
      timestamp: now,
      registryVersion: nextVersion,
      source,
    };
    newDecisions.push(record);

    return {
      ...item,
      approvalStatus: submission.decision,
      reviewedRevision: item.designRevision,
      selectedVariantId: record.selectedVariantId,
      reviewerFeedback: record.feedback || item.reviewerFeedback,
      reviewedBy: actor,
      reviewedAt: now,
    };
  });

  if (updatedCount === 0) {
    return { ok: false, code: 'NO_MATCHING_ITEMS', message: 'No matching design items found.' };
  }

  const draft: DesignGovernanceRegistry = {
    ...current,
    registryVersion: nextVersion,
    updatedAt: now,
    updatedBy: actor,
    checksum: '',
    items: nextItems,
    decisionHistory: [...newDecisions, ...current.decisionHistory].slice(0, 500),
  };
  draft.checksum = computeRegistryChecksum(draft);
  return { ok: true, next: draft, updatedCount };
}

export const INITIAL_FAMILIES: DesignFamilyMeta[] = [
  // Tier 1: Foundations
  {
    id: 'fam-foundations-palette',
    title: 'Palette & Surface Grammar',
    priority: 1,
    section: 'foundations',
    summary: 'Warm Ivory, Quiet Obsidian, Satin Champagne Gold and scrim rules governing every surface.',
    downstreamImpact: 'critical',
  },
  {
    id: 'fam-foundations-type',
    title: 'Typography & Scale',
    priority: 1,
    section: 'foundations',
    summary: 'Resolve display typeface policy (Recoleta vs Plus Jakarta Sans) and heading cadence.',
    downstreamImpact: 'critical',
  },
  {
    id: 'fam-foundations-orbs',
    title: 'Soft Glass Orbs & Icon Language',
    priority: 1,
    section: 'foundations',
    summary: 'Material sheen for dark, ivory, and theme-adaptive orbs — including colour-tint policy.',
    downstreamImpact: 'high',
  },
  {
    id: 'fam-foundations-rhythm',
    title: 'Radius, Spacing & Breakpoint Cadence',
    priority: 1,
    section: 'foundations',
    summary: 'Shared radius ladder, mobile-first density tiers and equal mobile/desktop targets.',
    downstreamImpact: 'critical',
  },

  // Tier 2: High-Reuse Shared Components
  {
    id: 'fam-comp-buttons',
    title: 'Button Hierarchy & Action Parity',
    priority: 2,
    section: 'components',
    summary: 'Unify AppButton, HOME_BUTTON_STYLES, and .cc-* pill roles across light and dark chambers.',
    downstreamImpact: 'critical',
  },
  {
    id: 'fam-comp-tabs',
    title: 'Segmented Controls, Tabs & Filter Chips',
    priority: 2,
    section: 'components',
    summary: 'Reconcile 4 competing segmented/tab primitives and FilterChip glyph spacing.',
    downstreamImpact: 'critical',
  },
  {
    id: 'fam-comp-cards',
    title: 'Card Families',
    priority: 2,
    section: 'components',
    summary: 'Functional ivory cards, immersive painterly cards, knowledge plates, and ExperienceCard.',
    downstreamImpact: 'critical',
  },
  {
    id: 'fam-comp-inputs',
    title: 'Form Inputs, Selectors & Date Pickers',
    priority: 2,
    section: 'components',
    summary: 'CustomSelect (89 consumers), CustomDatePicker (15), InputSurface, FieldGroup & TactileSwitch.',
    downstreamImpact: 'high',
  },
  {
    id: 'fam-comp-overlays',
    title: 'Modals, Sheets, Drawers & Popovers',
    priority: 2,
    section: 'components',
    summary: 'Standardise chrome across 34 overlay files without losing context-specific layouts.',
    downstreamImpact: 'high',
  },

  // Tier 3: Responsive Composition Patterns
  {
    id: 'fam-resp-headers',
    title: 'Section & Contextual Action Headers',
    priority: 3,
    section: 'patterns',
    summary: 'Title/subtitle left, action buttons right on desktop; clean compact wrapping on mobile.',
    downstreamImpact: 'high',
  },
  {
    id: 'fam-resp-grids',
    title: 'Compact Fact Grids & Content Densities',
    priority: 3,
    section: 'patterns',
    summary: '2-column mobile key/value fact grids where appropriate, full-bleed media where warranted.',
    downstreamImpact: 'high',
  },
  {
    id: 'fam-resp-nav',
    title: 'Navigation Continuity & Mobile Touch Floor',
    priority: 3,
    section: 'patterns',
    summary: 'Scroll restoration back to Home, mobile-safe touch targets, and sidebar/drawer behaviour.',
    downstreamImpact: 'high',
  },

  // Tier 4: Composite Interaction Patterns
  {
    id: 'fam-pat-composer',
    title: 'Council Ask Composer & Guide Pairing',
    priority: 4,
    section: 'patterns',
    summary: 'Desktop 2-column Ask + More Guides balance, taller textarea, zero duplicate navigation inside.',
    downstreamImpact: 'high',
  },
  {
    id: 'fam-pat-apps',
    title: 'App Tiles & Discovery Categorisation',
    priority: 4,
    section: 'patterns',
    summary: 'Icon orb placement, colour treatment, title/description hierarchy, and cross-category rules.',
    downstreamImpact: 'medium',
  },
  {
    id: 'fam-pat-media',
    title: 'Video & Topic Media Drawers',
    priority: 4,
    section: 'patterns',
    summary: '16:9 thumbnail proportions, bookmark/favourite overlay chips, and full-width mobile feeds.',
    downstreamImpact: 'medium',
  },

  // Tier 5: Specialised Domain Components
  {
    id: 'fam-spec-astrology',
    title: 'Astrological Charts, Timelines & 3D Flips',
    priority: 5,
    section: 'components',
    summary: 'Kundli SVGs, Cycle/Sky Balance pies, WarmObsidianTimeline, Tarot flip cards & Observatory modes.',
    downstreamImpact: 'scoped',
  },
  {
    id: 'fam-spec-labs',
    title: 'Existing Design Labs & Diagnostic Surfaces',
    priority: 5,
    section: 'components',
    summary: 'Preserve /font-lab, /banner-test, /card-workshop, Chart Intelligence & Admin Lab tables.',
    downstreamImpact: 'scoped',
  },

  // Tier 6: Individual Page Compositions
  {
    id: 'fam-page-core',
    title: 'Core Workspace Pages',
    priority: 6,
    section: 'pages',
    summary: 'Home, Discover Yourself, Apps Hub & Life Portrait — reviewed independently on 390px & 1440px.',
    downstreamImpact: 'critical',
  },
  {
    id: 'fam-page-tools',
    title: 'Deep Analytical & Consultation Pages',
    priority: 6,
    section: 'pages',
    summary: 'Chat, Chart Intelligence, Your Time / Trackers, Instant Clarity, Profiles & Landing.',
    downstreamImpact: 'high',
  },
];

const SEED_ITEMS: DesignGovernanceItem[] = [
  // ---- TIER 1: FOUNDATIONS ----
  {
    id: 'fnd-palette',
    familyId: 'fam-foundations-palette',
    section: 'foundations',
    priority: 1,
    title: 'Contemporary Royal Palette & Surface Roles',
    summary: 'Warm Ivory (#FAF7F2) canvas, Recessed Ivory (#EFEAE0), Quiet Obsidian (#101518 / #1B2027), Satin Champagne Gold (#CCBB98) and Soft Ink (#2D2923). No solid pure #000000 surfaces.',
    rationale: 'Preserves calm observatory warmth while keeping translucent dark scrims (bg-black/NN) available over full-bleed artwork.',
    mobileGuidance: 'High-contrast text on both ivory and obsidian chambers; keep card borders quiet (10–14% ink).',
    desktopGuidance: 'Use obsidian chambers sparingly to anchor focal workspaces against the warm ivory canvas.',
    classification: 'previously_approved',
    designRevision: 1,
    reviewedRevision: 1,
    approvalStatus: 'approved',
    implementationStatus: 'partial',
    verificationStatus: 'static_pass',
    selectedVariantId: 'contemporary-royal',
    variants: [
      { id: 'contemporary-royal', label: 'Contemporary Royal (Approved)', kind: 'existing', summary: 'Warm Ivory + Quiet Obsidian + Satin Gold; solid #000000 forbidden, translucent scrims allowed.', sourceFile: 'index.html' },
    ],
    ruleIds: ['CC-CONST-001', 'CC-VIS-001'],
    lintRuleKey: 'no-pure-black-surface',
    affectedPages: ['All workspace & public pages'],
    sourceFiles: ['index.html', 'components/admin/AdminDesignSystemReference.tsx'],
    consumerCount: 346,
    consumerFiles: ['index.html'],
    previewKey: 'palette',
    openIssues: ['2 solid bg-black occurrences baselined (LifePortraitGalleryHome, LifePortraitShowcaseSection)'],
    historicalBasis: 'DESIGN_CHANGE_REGISTER.md — Permanent Design Governance ("Contemporary Royal")',
  },
  {
    id: 'fnd-typography',
    familyId: 'fam-foundations-type',
    section: 'foundations',
    priority: 1,
    title: 'Primary Display Typeface Policy',
    summary: 'Tension found between codebase default (Recoleta display serif in typographyPresets.ts) and DESIGN_CHANGE_REGISTER.md (Plus Jakarta Sans everywhere except Life Portrait).',
    rationale: 'Locking one explicit policy eliminates mixed display headings across Home, Chart Breakdown, Insights, Apps, and Landing.',
    mobileGuidance: '16px bold section headings, 10px heading-to-content gap, legible body scale (13–14px).',
    desktopGuidance: '20px bold section headings, 28–32px page headings with crisp negative tracking.',
    classification: 'needs_confirmation',
    designRevision: 1,
    reviewedRevision: null,
    approvalStatus: 'needs_confirmation',
    implementationStatus: 'legacy_mixed',
    verificationStatus: 'unverified',
    selectedVariantId: null,
    variants: [
      { id: 'pjs-global', label: 'Plus Jakarta Sans Everywhere (Recoleta on Life Portrait)', kind: 'proposed', summary: 'Matches DESIGN_CHANGE_REGISTER.md line 114; clean modern observatory feel.', sourceFile: 'DESIGN_CHANGE_REGISTER.md' },
      { id: 'recoleta-editorial', label: 'Recoleta Serif Display + Plus Jakarta Sans Body', kind: 'existing', summary: 'Matches current lib/typographyPresets.ts & index.html DEFAULT_DISPLAY_PRESET_ID.', sourceFile: 'lib/typographyPresets.ts' },
    ],
    ruleIds: ['CC-VIS-002'],
    affectedPages: ['Home', 'Discover', 'Apps', 'Life Portrait', 'Chart Breakdown', 'Landing'],
    sourceFiles: ['lib/typographyPresets.ts', 'index.html', 'components/TypographyWorkspacePage.tsx'],
    consumerCount: 150,
    consumerFiles: ['components/app/ChartViewer.tsx', 'components/app/lifePortrait/LifePortraitGalleryHome.tsx', 'components/app/AppsHub.tsx'],
    previewKey: 'typography',
    openIssues: ['Policy conflict between typographyPresets.ts and DESIGN_CHANGE_REGISTER.md'],
    historicalBasis: 'Ambiguous — both sources exist in repo; requires founder confirmation.',
  },
  {
    id: 'fnd-soft-glass-orbs',
    familyId: 'fam-foundations-orbs',
    section: 'foundations',
    priority: 1,
    title: 'Soft Glass Orbs & Colour-Tint Policy',
    summary: 'Signature dual-radial-sheen Soft Glass icon containers for dark (.cc-glass-orb), ivory (.cc-glass-orb-light), and theme-adaptive (.cc-glass-orb-accent) surfaces.',
    rationale: 'Home and Apps currently mix monochrome muted-gold orbs with cool violet/blue/amber tinted orbs. Choose whether accent tints are intentional by category or unified.',
    mobileGuidance: 'Rounded square (11px radius), 36–40px orb size with crisp centered 16px Lucide glyph.',
    desktopGuidance: 'Identical lighting physics; subtle hover elevation without rainbow saturation.',
    classification: 'needs_confirmation',
    designRevision: 1,
    reviewedRevision: null,
    approvalStatus: 'needs_confirmation',
    implementationStatus: 'partial',
    verificationStatus: 'browser_verified_both',
    selectedVariantId: null,
    variants: [
      { id: 'unified-champagne', label: 'Unified Muted Champagne / Obsidian', kind: 'existing', summary: 'Restrained gold/umber orbs matching WorkspaceSidebar and Admin Reference.', sourceFile: 'index.html' },
      { id: 'category-tinted', label: 'Subtle Category-Tinted Soft Glass', kind: 'proposed', summary: 'Soft pastel glass tints per domain (Timing=blue/violet, Love=rose, Wealth=amber, Identity=gold) to preserve App vibrancy (UI-006).', sourceFile: 'components/app/AppsHub.tsx' },
    ],
    ruleIds: ['CC-VIS-004'],
    affectedPages: ['Home', 'Apps Hub', 'Workspace Sidebar', 'Your Time'],
    sourceFiles: ['index.html', 'components/app/AppsHub.tsx', 'components/app/home/HomeVisualPrimitives.tsx'],
    consumerCount: 9,
    consumerFiles: [],
    previewKey: 'orbs',
    openIssues: ['UI-006: App icon colour vibrancy vs monochrome restraint needs explicit direction'],
    historicalBasis: 'Orb geometry approved in DESIGN_CHANGE_REGISTER.md; category tint choice needs confirmation.',
  },
  {
    id: 'fnd-rhythm-breakpoints',
    familyId: 'fam-foundations-rhythm',
    section: 'foundations',
    priority: 1,
    title: 'Radius Ladder, Spacing & Device-Equal Viewports',
    summary: '24px chambers, 16px cards, 11px icon orbs, 12px inputs, full pills for compact actions. Independent mobile (360/390px) & desktop (1024/1440px) optimisation.',
    rationale: 'Prevents bloated mobile padding and stretched sparse desktop containers.',
    mobileGuidance: 'Compact 16px horizontal padding, 10px heading-to-content gap, 20px section cadence.',
    desktopGuidance: 'Use horizontal space purposefully with balanced 2–4 column grids and calm density.',
    classification: 'previously_approved',
    designRevision: 1,
    reviewedRevision: 1,
    approvalStatus: 'approved',
    implementationStatus: 'partial',
    verificationStatus: 'browser_verified_both',
    selectedVariantId: 'device-equal-ladder',
    variants: [
      { id: 'device-equal-ladder', label: 'Standard Radius Ladder & 5-Breakpoint Matrix', kind: 'existing', summary: '360 / 390 / 768 / 1024 / 1440px independently verified.', sourceFile: 'docs/DESIGN_CODE.md' },
    ],
    ruleIds: ['CC-CONST-002', 'CC-VIS-003', 'CC-RESP-001', 'CC-RESP-002', 'CC-RESP-005'],
    affectedPages: ['All workspace pages'],
    sourceFiles: ['docs/DESIGN_CODE.md', 'scripts/verifyUiViewports.mjs'],
    consumerCount: 346,
    consumerFiles: [],
    previewKey: 'rhythm',
    historicalBasis: 'Founder directive (Device-equal design) + DESIGN_CHANGE_REGISTER.md.',
  },

  // ---- TIER 2: HIGH-REUSE SHARED COMPONENTS ----
  {
    id: 'cmp-buttons',
    familyId: 'fam-comp-buttons',
    section: 'components',
    priority: 2,
    title: 'Canonical Button Hierarchy (.cc-* / AppButton)',
    summary: 'One unified role ladder: Satin Gold primary (.cc-brass-pill), Quiet Obsidian secondary on light (.cc-obsidian-btn), Smoked Glass secondary on dark (.cc-smoked-glass-btn), Soft Ivory utility (.cc-utility-pill), plain text nav link.',
    rationale: 'Fixes Open Chat / Open topic / Add funds button drift (UI-004) without banning specialized raw interactive triggers.',
    mobileGuidance: 'Minimum 40–44px tap height for primary actions; paired full-width buttons where appropriate (e.g. Dasha | Transit).',
    desktopGuidance: 'Crisp 32–40px compact pill heights aligned consistently with adjacent inputs and headers.',
    classification: 'previously_approved',
    designRevision: 1,
    reviewedRevision: 1,
    approvalStatus: 'approved',
    implementationStatus: 'legacy_mixed',
    verificationStatus: 'static_pass',
    selectedVariantId: 'canonical-four-roles',
    variants: [
      { id: 'canonical-four-roles', label: 'Canonical 4-Role Hierarchy (Approved)', kind: 'existing', summary: 'Brass primary, Obsidian secondary (light), Smoked Glass (dark), Ivory utility + text nav links.', sourceFile: 'components/app/home/HomeVisualPrimitives.tsx' },
      { id: 'merge-appbutton', label: 'Map AppButton Variants to .cc-* Tokens', kind: 'proposed', summary: 'Make AppButton internally emit exact .cc-* tokens so 19 AppButton files and 7 HOME_BUTTON_STYLES files look identical.', sourceFile: 'components/app/ui/primitives.tsx' },
    ],
    ruleIds: ['CC-COMP-001'],
    affectedPages: ['Home', 'Discover', 'Apps', 'Life Portrait', 'Chat', 'Dasha Explorer', 'Instant Clarity'],
    sourceFiles: ['components/app/ui/primitives.tsx', 'components/app/home/HomeVisualPrimitives.tsx', 'index.html'],
    consumerCount: 26,
    consumerFiles: [],
    previewKey: 'buttons',
    openIssues: ['UI-004: Open Chat vs Open topic styling parity pending Step 5 consolidation'],
    historicalBasis: 'DESIGN_CHANGE_REGISTER.md — Mandatory Rules #1',
  },
  {
    id: 'cmp-segmented-tabs',
    familyId: 'fam-comp-tabs',
    section: 'components',
    priority: 2,
    title: 'Segmented Controls, Tabs & Filter Chips',
    summary: 'Currently 4 overlapping controls coexist: SegmentedControl (8 files), SlidingSegmentedControl (25 files in Chart Intelligence), ModuleTabBar (9 files), and FilterChip (9 files).',
    rationale: 'Establish clear visual unity (or explicit role boundaries) so toggles feel like one product while keeping Chart Intelligence tactile ergonomics intact.',
    mobileGuidance: 'Single-row horizontal swipe rails with no arrow clutter; FilterChip leadingIcon enforces planet-glyph gap (UI-001).',
    desktopGuidance: 'Restrained recessed ivory tracks (#EFEAE0), smooth active pill indicator, desktop arrow buttons only on long rails.',
    classification: 'proposed_standard',
    designRevision: 1,
    reviewedRevision: null,
    approvalStatus: 'proposed',
    implementationStatus: 'legacy_mixed',
    verificationStatus: 'unverified',
    selectedVariantId: null,
    variants: [
      { id: 'role-split', label: 'Unified Visual Tokens, Keep Two Roles', kind: 'proposed', summary: 'SegmentedControl for 2–4 compact toggles; SlidingSegmentedControl/ModuleTabBar for analytical views; FilterChip for multi-tag rails.' },
      { id: 'single-sliding', label: 'Standardise on SlidingSegmentedControl Style', kind: 'proposed', summary: 'Adopt the smooth sliding indicator across both App Core and Chart Intelligence.', sourceFile: 'components/app/intelligence/ui/SlidingSegmentedControl.tsx' },
      { id: 'keep-separate', label: 'Keep Existing Variants Unchanged', kind: 'existing', summary: 'Leave current implementations distinct per workspace.' },
    ],
    ruleIds: ['CC-COMP-006', 'CC-VIS-005'],
    lintRuleKey: 'glyph-touching-label',
    affectedPages: ['Discover', 'Apps', 'Life Portrait', 'Chart Intelligence', 'Home', 'Admin'],
    sourceFiles: ['components/app/ui/primitives.tsx', 'components/app/intelligence/ui/SlidingSegmentedControl.tsx', 'components/app/intelligence/ui/ModuleTabBar.tsx'],
    consumerCount: 51,
    consumerFiles: [],
    previewKey: 'tabs',
    historicalBasis: 'Unreviewed coexistence discovered during Step 1 inventory.',
  },
  {
    id: 'cmp-cards',
    familyId: 'fam-comp-cards',
    section: 'components',
    priority: 2,
    title: 'Three Core Card Families',
    summary: 'Functional Card (ivory + hairline + icon top-left), Immersive Card (HomeOverlayTile full-bleed art + subtle radial scrim), and Signature Knowledge Plate (ObsidianBrassTextPlate with optional play hint).',
    rationale: 'Eliminates one-off card chrome while allowing SurfaceCard and ExperienceCard to map cleanly into these three archetypes.',
    mobileGuidance: 'Rounded 16px, compact 14px padding, crisp text hierarchy without cramped metadata.',
    desktopGuidance: 'Balanced aspect ratios (4:3 plates, 16:9 media), consistent border contrast and hover lift.',
    classification: 'previously_approved',
    designRevision: 1,
    reviewedRevision: 1,
    approvalStatus: 'approved',
    implementationStatus: 'partial',
    verificationStatus: 'browser_verified_both',
    selectedVariantId: 'three-card-families',
    variants: [
      { id: 'three-card-families', label: 'Three Card Families (Approved)', kind: 'existing', summary: 'Functional ivory, Immersive artwork overlay, Obsidian & Satin Gold plate.', sourceFile: 'components/app/lifePortrait/ExplorationPainterlyCard.tsx' },
      { id: 'align-experience-card', label: 'Align ExperienceCard & SurfaceCard Chrome', kind: 'proposed', summary: 'Bring remaining legacy card wrappers into the exact radius/border/shadow tokens.' },
    ],
    ruleIds: ['CC-COMP-003'],
    affectedPages: ['Home', 'Apps', 'Life Portrait', 'Instant Clarity', 'Store'],
    sourceFiles: ['components/app/home/HomeVisualPrimitives.tsx', 'components/app/lifePortrait/ExplorationPainterlyCard.tsx', 'components/app/ExperienceCard.tsx', 'components/app/ui/primitives.tsx'],
    consumerCount: 33,
    consumerFiles: [],
    previewKey: 'cards',
    historicalBasis: 'DESIGN_CHANGE_REGISTER.md — Mandatory Rules #3',
  },
  {
    id: 'cmp-forms',
    familyId: 'fam-comp-inputs',
    section: 'components',
    priority: 2,
    title: 'Custom Selectors, Date Pickers & Input Surfaces',
    summary: 'Zero raw <select> or <input type="date"> across the entire repo (89 CustomSelect + 15 CustomDatePicker consumers). Standardise InputSurface, FieldGroup, and TactileSwitch styling.',
    rationale: 'Guarantees consistent warm-ivory focus rings, accessible menus, and native-free controls across every platform.',
    mobileGuidance: 'Matched 38–42px control heights side-by-side (e.g. Search + Sort row on Profiles).',
    desktopGuidance: 'Crisp subtle hairline focus rings (.cc-focus-ring), clean dropdown menu widths.',
    classification: 'previously_approved',
    designRevision: 1,
    reviewedRevision: 1,
    approvalStatus: 'approved',
    implementationStatus: 'implemented',
    verificationStatus: 'static_pass',
    selectedVariantId: 'custom-controls',
    variants: [
      { id: 'custom-controls', label: 'CustomSelect + CustomDatePicker (Enforced)', kind: 'existing', summary: '100% compliant — 0 raw native selects or date inputs found.', sourceFile: 'components/app/CustomSelect.tsx' },
    ],
    ruleIds: ['CC-COMP-005'],
    lintRuleKey: 'no-raw-select',
    affectedPages: ['All forms, filters & birth-detail editors'],
    sourceFiles: ['components/app/CustomSelect.tsx', 'components/app/CustomDatePicker.tsx', 'components/app/ui/primitives.tsx', 'components/app/intelligence/ui/TactileSwitch.tsx'],
    consumerCount: 112,
    consumerFiles: [],
    previewKey: 'inputs',
    historicalBasis: 'AGENTS.md §5 — Never raw <select>/<input type="date">.',
  },
  {
    id: 'cmp-overlays',
    familyId: 'fam-comp-overlays',
    section: 'components',
    priority: 2,
    title: 'Modals, Bottom Sheets, Drawers & Popovers',
    summary: '34 separate overlay files with 93 `fixed inset-0` blocks currently define slightly different radii, backdrop scrims, z-index layers, and close buttons.',
    rationale: 'Unifying the overlay shell grammar gives consistent Escape handling, focus trapping, and mobile bottom-sheet ergonomics without flattening content.',
    mobileGuidance: 'Slide-up sheet or full-height drawer with comfortable 44px close button and safe-area padding.',
    desktopGuidance: 'Centered modal (24px radius) or crisp right-side drawer with subtle frosted backdrop.',
    classification: 'unreviewed',
    designRevision: 1,
    reviewedRevision: null,
    approvalStatus: 'unreviewed',
    implementationStatus: 'legacy_mixed',
    verificationStatus: 'unverified',
    selectedVariantId: null,
    variants: [
      { id: 'unified-shell', label: 'Unified Responsive Overlay Shell', kind: 'proposed', summary: 'Bottom-sheet on mobile (<640px), centered modal/drawer on desktop (>=640px), shared Escape/scrim/close-button contract.' },
      { id: 'audit-only', label: 'Audit Existing Overlays Without Wrapper Change', kind: 'existing', summary: 'Standardise backdrop blur, z-index tokens, and close button sizing in place.' },
    ],
    ruleIds: ['CC-INT-002'],
    affectedPages: ['Chat', 'Profiles', 'Discover', 'Life Portrait', 'Instant Clarity', 'Time Tracker', 'Admin'],
    sourceFiles: ['components/app/intelligence/ui/FloatingPopover.tsx', 'components/app/CompanionProfileSheet.tsx', 'components/instantClarity/PackageDetailSheet.tsx'],
    consumerCount: 34,
    consumerFiles: [],
    previewKey: 'overlays',
    historicalBasis: 'Discovered during Step 1 inventory (34 overlay files).',
  },

  // ---- TIER 3: RESPONSIVE COMPOSITION PATTERNS ----
  {
    id: 'resp-header-slots',
    familyId: 'fam-resp-headers',
    section: 'patterns',
    priority: 3,
    title: 'Contextual Header Action Alignment',
    summary: 'Keep title & subtitle left-aligned and place action button groups right-aligned on desktop (md:+), avoiding empty dead space on the right half of cards.',
    rationale: 'Fixed on Discover (UI-002 via WhatItMeansBlock headerSlot); now proposed as the reusable pattern for analytical & topic headers.',
    mobileGuidance: 'Clean vertical stack with compact wrapped button row beneath the title.',
    desktopGuidance: '2-zone flex row: title/subtitle left, action buttons right-aligned vertically centered.',
    classification: 'proposed_standard',
    designRevision: 1,
    reviewedRevision: null,
    approvalStatus: 'proposed',
    implementationStatus: 'partial',
    verificationStatus: 'browser_verified_both',
    selectedVariantId: 'split-right-actions',
    variants: [
      { id: 'split-right-actions', label: 'Split Header — Actions Right on Desktop', kind: 'existing', summary: 'Used in WhatItMeansBlock & AdaptiveSplitHeader; eliminates dead right-side space.', sourceFile: 'components/app/WhatItMeansBlock.tsx' },
    ],
    ruleIds: ['CC-COMP-002', 'CC-RESP-003'],
    affectedPages: ['Discover', 'Chart Breakdown', 'Chart Intelligence', 'Life Portrait'],
    sourceFiles: ['components/app/WhatItMeansBlock.tsx', 'components/app/intelligence/ui/AdaptiveSplitHeader.tsx'],
    consumerCount: 22,
    consumerFiles: [],
    previewKey: 'header-slots',
    historicalBasis: 'UI-002 fix on Discover; pending approval as cross-app standard.',
  },
  {
    id: 'resp-fact-grids',
    familyId: 'fam-resp-grids',
    section: 'patterns',
    priority: 3,
    title: 'Compact Key/Value Fact Grids (2-Col Mobile)',
    summary: 'Short key/value definition lists (<dl>) render 2 columns on mobile (spanning 2 cols only for multi-line prose items like Yogas/Aspects) instead of tall 1-col stacks.',
    rationale: 'Fixed on Discover PlanetSnapshotCard (UI-003). Does NOT apply to prose/sentence rows or dense diagnostic tables.',
    mobileGuidance: 'grid-cols-2 gap-2 with compact 10px–12px padding; long values use col-span-2.',
    desktopGuidance: 'grid-cols-2 sm:grid-cols-3/4 matching surrounding panel rhythm.',
    classification: 'previously_approved',
    designRevision: 1,
    reviewedRevision: 1,
    approvalStatus: 'approved',
    implementationStatus: 'partial',
    verificationStatus: 'static_pass',
    selectedVariantId: 'compact-2col-mobile',
    variants: [
      { id: 'compact-2col-mobile', label: '2-Column Mobile Compact Fact Grid', kind: 'existing', summary: 'Applied to PlanetSnapshotCard; prose items explicitly col-span-2.', sourceFile: 'components/app/discover/PlanetSnapshotCard.tsx' },
    ],
    ruleIds: ['CC-RESP-004'],
    lintRuleKey: 'compact-dl-mobile-grid',
    affectedPages: ['Discover', 'Chart Intelligence', 'Birth Chart', 'Chart Insights'],
    sourceFiles: ['components/app/discover/PlanetSnapshotCard.tsx', 'components/app/intelligence/AnalyticalKundliPanel.tsx'],
    consumerCount: 2,
    consumerFiles: ['components/app/intelligence/AnalyticalKundliPanel.tsx'],
    previewKey: 'fact-grids',
    openIssues: ['2 baselined occurrences in AnalyticalKundliPanel.tsx to evaluate (compact vs prose)'],
    historicalBasis: 'Founder screenshot feedback (UI-003) + DESIGN_CODE.md.',
  },
  {
    id: 'resp-nav-touch',
    familyId: 'fam-resp-nav',
    section: 'patterns',
    priority: 3,
    title: 'Navigation Continuity & Mobile Touch Targets',
    summary: 'Preserve Home scroll position across sub-pages via session storage + contextual Back to Home link; keep floating scroll controls hidden on narrow mobile; raise tiny action links.',
    rationale: 'Runtime viewport audit caught 24px links on Home and 19–22px buttons on Discover mobile.',
    mobileGuidance: 'Minimum 40px–44px interactive touch area (via invisible padding where visual minimalism matters).',
    desktopGuidance: 'Keep clean compact visual spacing with crisp hover states and floating scroll buttons.',
    classification: 'proposed_standard',
    designRevision: 1,
    reviewedRevision: null,
    approvalStatus: 'proposed',
    implementationStatus: 'partial',
    verificationStatus: 'browser_verified_mobile',
    selectedVariantId: null,
    variants: [
      { id: 'touch-40-padded', label: '40px Touch Hit-Box (Padded Visual Link)', kind: 'proposed', summary: 'Keeps compact editorial look visually while satisfying mobile tap ergonomics.' },
      { id: 'touch-44-strict', label: 'Strict 44px Visible Button Floor', kind: 'proposed', summary: 'Increases visible button heights on mobile across all links/actions.' },
    ],
    ruleIds: ['CC-INT-001', 'CC-INT-004'],
    affectedPages: ['All workspace pages'],
    sourceFiles: ['components/app/AppLayout.tsx', 'components/FloatingScrollControls.tsx', 'components/app/navigation/SidebarNavTree.tsx'],
    consumerCount: 11,
    consumerFiles: [],
    previewKey: 'touch-nav',
    openIssues: ['UI-007: Home scroll restoration needs full route-return test', 'Mobile <28px targets flagged on /app/home and /app/videos'],
    historicalBasis: 'DESIGN_CHANGE_REGISTER.md #5 + browser audit findings.',
  },

  // ---- TIER 4: COMPOSITE INTERACTION PATTERNS ----
  {
    id: 'pat-composer',
    familyId: 'fam-pat-composer',
    section: 'patterns',
    priority: 4,
    title: 'Home Council Ask Composer & 2-Column Pairing',
    summary: 'On desktop, pair Ask a Question beside More Guides (3×2 grid) with generous textarea height and no redundant All Guides / Open Chat links inside the input box.',
    rationale: 'Matches founder feedback from earlier screenshot review — verified visually on 1440px Home capture.',
    mobileGuidance: 'Full-width stacked Ask chamber with circular guide orbs and compact prompt box.',
    desktopGuidance: 'Balanced 2-column grid where composer textarea fills available vertical height cleanly.',
    classification: 'needs_confirmation',
    designRevision: 1,
    reviewedRevision: null,
    approvalStatus: 'needs_confirmation',
    implementationStatus: 'implemented',
    verificationStatus: 'browser_verified_both',
    selectedVariantId: 'two-col-clean-composer',
    variants: [
      { id: 'two-col-clean-composer', label: '2-Column Balanced Composer (Current)', kind: 'existing', summary: 'Already live in HomeCouncilQuickAsk; crisp on 1440px screenshot.', sourceFile: 'components/app/home/HomeCouncilQuickAsk.tsx' },
    ],
    ruleIds: ['CC-COMPOS-001', 'CC-RESP-003'],
    affectedPages: ['Home'],
    sourceFiles: ['components/app/home/HomeCouncilQuickAsk.tsx'],
    consumerCount: 1,
    consumerFiles: ['components/app/AppDashboardHome.tsx'],
    previewKey: 'composer',
    openIssues: ['UI-008: Verify no duplicate links remain across mobile/desktop states'],
    historicalBasis: 'Founder screenshot feedback — ready for formal approval lock.',
  },
  {
    id: 'pat-app-tiles',
    familyId: 'fam-pat-apps',
    section: 'patterns',
    priority: 4,
    title: 'App Tile Layout & Cross-Category Placement',
    summary: 'Stacked vertical card with Soft Glass orb top-left, quiet star/heart top-right, title + concise tagline below. Note: current /app/apps has a duplicate "Timing" pill and "Chart Breakdown" in two categories.',
    rationale: 'Intentional cross-category curation is a product choice — separate that decision from fixing the accidental duplicate "Timing" filter pill.',
    mobileGuidance: '2-column grid on Home & Apps Hub with readable 2-line descriptions.',
    desktopGuidance: '3-column grid on Apps Hub with consistent orb sizing and hover elevation.',
    classification: 'needs_confirmation',
    designRevision: 1,
    reviewedRevision: null,
    approvalStatus: 'needs_confirmation',
    implementationStatus: 'legacy_mixed',
    verificationStatus: 'browser_verified_both',
    selectedVariantId: null,
    variants: [
      { id: 'strict-single-cat', label: 'One Canonical Category per App', kind: 'proposed', summary: 'Removes cross-category duplication (Chart Breakdown appears once).' },
      { id: 'allow-curated-dup', label: 'Allow Intentional Cross-Category Placement', kind: 'proposed', summary: 'Keep intentional highlights (only fix the duplicate "Timing" filter pill bug).' },
    ],
    ruleIds: ['CC-VIS-004', 'CC-COMP-003'],
    affectedPages: ['Home', 'Apps Hub'],
    sourceFiles: ['components/app/AppsHub.tsx', 'components/app/AppDashboardHome.tsx'],
    consumerCount: 2,
    consumerFiles: ['components/app/AppsHub.tsx', 'components/app/AppDashboardHome.tsx'],
    previewKey: 'app-tiles',
    openIssues: ['Duplicate "Timing" filter chip on /app/apps (objective bug)', 'Orb tint consistency linked to fnd-soft-glass-orbs'],
    historicalBasis: 'Browser verification of /app/apps (390px & 1440px).',
  },
  {
    id: 'pat-media-drawers',
    familyId: 'fam-pat-media',
    section: 'patterns',
    priority: 4,
    title: '16:9 Media Cards, Overlay Chips & Topic Drawers',
    summary: 'Full-width 16:9 video thumbnails on mobile, 4-column grid on desktop, exact Discover Bookmark/Heart overlay chips (#2D6A4F / #7A3E36 / #1F2229/70). Enlarge microscopic thumbnails inside topic drawers (UI-005).',
    rationale: 'Preserves consistent media proportions and Watch Later / Favourite affordances across Discover, Home, and drawers.',
    mobileGuidance: 'Full-width edge-friendly 16:9 cards; crisp top-right overlay chips.',
    desktopGuidance: 'Clean 3–4 column grid; drawers show prominent 16:9 preview instead of tiny square thumb.',
    classification: 'proposed_standard',
    designRevision: 1,
    reviewedRevision: null,
    approvalStatus: 'proposed',
    implementationStatus: 'partial',
    verificationStatus: 'browser_verified_both',
    selectedVariantId: 'canonical-16-9-media',
    variants: [
      { id: 'canonical-16-9-media', label: 'Canonical 16:9 MediaCard + Discover Chips', kind: 'proposed', summary: 'One consistent video card & overlay chip standard across Discover, Home & drawers.' },
    ],
    ruleIds: ['CC-COMP-004'],
    affectedPages: ['Discover', 'Home', 'Watch Page'],
    sourceFiles: ['components/app/DiscoverVideosPage.tsx', 'components/app/home/LearnMoreAboutYourselfSection.tsx'],
    consumerCount: 2,
    consumerFiles: [],
    previewKey: 'media-cards',
    openIssues: ['UI-005: Enlarge video thumbnail inside Home topic preview drawer'],
    historicalBasis: 'DESIGN_CHANGE_REGISTER.md video overlay chips + UI-005 screenshot feedback.',
  },

  // ---- TIER 5: SPECIALISED COMPONENTS ----
  {
    id: 'spec-astro-visuals',
    familyId: 'fam-spec-astrology',
    section: 'components',
    priority: 5,
    title: 'Astrological Charts, Timelines & Tarot Flips',
    summary: 'Bespoke domain renderers (KundliChartCanvas, TransitKundliChart, CyclePieChart, SkyBalancePie, WarmObsidianTimeline, TarotCardSpread 3D flips, Observatory chat backdrops).',
    rationale: 'Exempt from generic card/button flattening so analytical fidelity and atmosphere remain untouched.',
    mobileGuidance: 'Retain full 12-house / chart legibility; never drop sub-layers to fit narrow columns.',
    desktopGuidance: 'Allow rich spacious multi-panel observatory layouts.',
    classification: 'specialised_variant',
    designRevision: 1,
    reviewedRevision: 1,
    approvalStatus: 'approved',
    implementationStatus: 'specialised',
    verificationStatus: 'unverified',
    selectedVariantId: 'preserve-specialised',
    variants: [
      { id: 'preserve-specialised', label: 'Preserve Domain-Specific Visuals (Exempt)', kind: 'specialised', summary: 'Protected from generic UI flattening; audited only for overflow, legibility & contrast.' },
    ],
    ruleIds: ['CC-GOV-002'],
    affectedPages: ['Birth Chart', 'Chart Intelligence', 'Time Tracker', 'Transit Tracker', 'Chat'],
    sourceFiles: ['components/app/KundliChartCanvas.tsx', 'components/app/timetracker/WarmObsidianTimeline.tsx', 'components/app/TarotCardSpread.tsx'],
    consumerCount: 7,
    consumerFiles: [],
    previewKey: 'specialised-astro',
    historicalBasis: 'AGENTS.md §1.4 & §3.1 — Preservation-first analytical fidelity.',
  },
  {
    id: 'spec-existing-labs',
    familyId: 'fam-spec-labs',
    section: 'components',
    priority: 5,
    title: 'Retained Design Labs (/font-lab, /banner-test, /card-workshop)',
    summary: 'Preserve existing experimental studios and link them directly from the Design Control Centre instead of duplicating or deleting them.',
    rationale: 'Zero destructive cleanup; keeps founder creative tools immediately reachable.',
    mobileGuidance: 'Accessible via direct link cards in the Control Centre.',
    desktopGuidance: 'Direct open links alongside interactive previews.',
    classification: 'previously_approved',
    designRevision: 1,
    reviewedRevision: 1,
    approvalStatus: 'approved',
    implementationStatus: 'specialised',
    verificationStatus: 'static_pass',
    selectedVariantId: 'keep-linked',
    variants: [
      { id: 'keep-linked', label: 'Retain & Link from Control Centre (Approved)', kind: 'specialised', summary: 'Keep /font-lab, /banner-test, /card-workshop intact and linked.' },
    ],
    ruleIds: ['CC-GOV-001', 'CC-GOV-002'],
    affectedPages: ['/font-lab', '/banner-test', '/card-workshop', '/app/admin/design-system'],
    sourceFiles: ['components/TypographyWorkspacePage.tsx', 'components/landing/BannerStyleTestPage.tsx', 'components/app/lifePortrait/CardDesignWorkshopPage.tsx'],
    consumerCount: 3,
    consumerFiles: [],
    previewKey: 'labs',
    historicalBasis: 'Founder confirmation #3.',
  },

  // ---- TIER 6: INDIVIDUAL PAGE COMPOSITIONS ----
  {
    id: 'pg-home',
    familyId: 'fam-page-core',
    section: 'pages',
    priority: 6,
    title: 'Home Dashboard (/app/home)',
    summary: 'Central observatory workspace: daily strip, Dasha/Transit paired controls, Council Quick Ask + More Guides, Emotional Discovery, Learn More plates, Explore Birth Chart, Instant Clarity & Apps.',
    rationale: 'Highest traffic workspace entry point; both mobile and desktop layouts already captured and reviewed.',
    mobileGuidance: '50/50 paired tracker buttons, compact section cadence, 2-col grids where scannable.',
    desktopGuidance: 'Balanced 2-col composer, 2-row Learn More plate wall, calm vertical breathing room.',
    classification: 'needs_confirmation',
    designRevision: 1,
    reviewedRevision: null,
    approvalStatus: 'needs_confirmation',
    implementationStatus: 'partial',
    verificationStatus: 'browser_verified_both',
    variants: [
      { id: 'home-current', label: 'Current Home Composition', kind: 'existing', summary: 'Live preview captured at 390px & 1440px.' },
    ],
    ruleIds: ['CC-RESP-003', 'CC-COMPOS-001'],
    affectedPages: ['/app/home'],
    sourceFiles: ['components/app/AppDashboardHome.tsx'],
    consumerCount: 1,
    consumerFiles: ['components/app/AppRoutes.tsx'],
    previewKey: 'page-preview',
    routePath: '/app/home?preview=1',
    screenshotSlug: 'app-home',
    openIssues: ['UI-006 monochrome App icons', 'UI-009 daily reading strip check', 'Mobile <28px text links'],
  },
  {
    id: 'pg-videos',
    familyId: 'fam-page-core',
    section: 'pages',
    priority: 6,
    title: 'Discover Yourself (/app/videos)',
    summary: 'Chart-matched Vedic video library with My Chart / Life Areas / Cosmic Library lenses, chip rails, What It Means panel, and responsive video feeds.',
    rationale: 'Recently received UI-001, UI-002, UI-003 fixes; ready for visual sign-off across mobile & desktop.',
    mobileGuidance: 'Full-width 16:9 cards, compact sticky lens bar, native swipeable chips.',
    desktopGuidance: '4-column YouTube grid, right-aligned What It Means header actions.',
    classification: 'previously_approved',
    designRevision: 1,
    reviewedRevision: 1,
    approvalStatus: 'approved',
    implementationStatus: 'implemented',
    verificationStatus: 'browser_verified_both',
    variants: [
      { id: 'videos-current', label: 'Post UI-001/002/003 Discover Layout', kind: 'existing', summary: 'Overflow 0px, planet glyph gaps fixed, header buttons right-aligned.' },
    ],
    ruleIds: ['CC-VIS-005', 'CC-COMP-002', 'CC-RESP-004'],
    affectedPages: ['/app/videos'],
    sourceFiles: ['components/app/DiscoverVideosPage.tsx', 'components/app/WhatItMeansBlock.tsx', 'components/app/discover/PlanetSnapshotCard.tsx'],
    consumerCount: 1,
    consumerFiles: ['components/app/AppRoutes.tsx'],
    previewKey: 'page-preview',
    routePath: '/app/videos?preview=1',
    screenshotSlug: 'app-videos',
    openIssues: ['Mobile <28px title/dismiss buttons warning'],
    historicalBasis: 'UX-01 (DESIGN_CHANGE_REGISTER.md) + UI-001/002/003 fixes.',
  },
  {
    id: 'pg-apps',
    familyId: 'fam-page-core',
    section: 'pages',
    priority: 6,
    title: 'Apps Hub (/app/apps)',
    summary: 'Observatory index of flagship tools (Instant Clarity, Life Portrait) and mini-apps grouped by category with search, favourites, and Vedic/Western mode.',
    rationale: 'Desktop screenshot exposed duplicate "Timing" chip and orphaned "Learn & Reflect" pill wrap; orb tint choice awaits your decision.',
    mobileGuidance: 'Clean 2-col compact grid or stacked list (decide against current single-column cards).',
    desktopGuidance: 'Single clean chip row without orphan wrap, 2-col flagship cards, 3-col index.',
    classification: 'unreviewed',
    designRevision: 1,
    reviewedRevision: null,
    approvalStatus: 'unreviewed',
    implementationStatus: 'legacy_mixed',
    verificationStatus: 'browser_verified_both',
    variants: [
      { id: 'apps-current', label: 'Current Apps Hub Layout', kind: 'existing', summary: 'Inspected at 390px & 1440px.' },
    ],
    ruleIds: ['CC-COMP-003', 'CC-VIS-004'],
    affectedPages: ['/app/apps'],
    sourceFiles: ['components/app/AppsHub.tsx'],
    consumerCount: 1,
    consumerFiles: ['components/app/AppRoutes.tsx'],
    previewKey: 'page-preview',
    routePath: '/app/apps?preview=1',
    screenshotSlug: 'app-apps',
    openIssues: ['Duplicate "Timing" filter pill', 'Orphan "Learn & Reflect" wrap on desktop', 'Cross-category Chart Breakdown', 'Mixed orb tints'],
  },
  {
    id: 'pg-life-portrait',
    familyId: 'fam-page-core',
    section: 'pages',
    priority: 6,
    title: 'Life Portrait (/app/life-portrait)',
    summary: 'Living chapter book with gold-embossed Birth Chart Exploration plates, painterly life domain cards, planet portraits, and key yogas.',
    rationale: 'Visual audit spotted dark unrendered Planets/Wealth/Identity cards, orphan Ketu slot, and duplicate profile label "Aditya (Aditya (Sample))".',
    mobileGuidance: '2×4 plates look crisp; evaluate 3-col vs 2-col Planets grid to avoid orphan 9th card.',
    desktopGuidance: '4×2 plates with crisp Recoleta display header; clean profile dropdown copy.',
    classification: 'unreviewed',
    designRevision: 1,
    reviewedRevision: null,
    approvalStatus: 'unreviewed',
    implementationStatus: 'partial',
    verificationStatus: 'browser_verified_both',
    variants: [
      { id: 'lp-current', label: 'Current Life Portrait Gallery', kind: 'existing', summary: 'Inspected at 390px & 1440px.' },
    ],
    ruleIds: ['CC-VIS-001', 'CC-COMP-004'],
    affectedPages: ['/app/life-portrait'],
    sourceFiles: ['components/app/lifePortrait/LifePortraitGalleryHome.tsx', 'components/app/lifePortrait/ExplorationPainterlyCard.tsx'],
    consumerCount: 1,
    consumerFiles: ['components/app/AppRoutes.tsx'],
    previewKey: 'page-preview',
    routePath: '/app/life-portrait?preview=1',
    screenshotSlug: 'app-life-portrait',
    openIssues: ['Baselined solid bg-black surface', 'Dark Planets/Life/Wealth cards at capture', 'Duplicate "Aditya (Aditya (Sample))" label'],
  },
  {
    id: 'pg-secondary-workspace',
    familyId: 'fam-page-tools',
    section: 'pages',
    priority: 6,
    title: 'Deep Tools & Consultation Pages (Chat, CI, Timing, Clarity, Landing)',
    summary: 'Covers Chat, Consultants, Chart Intelligence (11 workspaces), Your Time / Time / Dasha / Transit Trackers, Instant Clarity, Store, Profiles, Notes, Favourites, Account, and Landing.',
    rationale: 'Queued for dedicated mobile & desktop screenshot review after core shared families are locked.',
    mobileGuidance: 'Independent 360/390px audits preserving 100dvh Chat and analytical readability.',
    desktopGuidance: 'Full observatory workspace spacing at 1024/1440px.',
    classification: 'unreviewed',
    designRevision: 1,
    reviewedRevision: null,
    approvalStatus: 'unreviewed',
    implementationStatus: 'legacy_mixed',
    verificationStatus: 'unverified',
    variants: [
      { id: 'tools-queued', label: 'Queued for Step 6 Route-by-Route Audit', kind: 'existing', summary: 'Will capture & review screenshots independently on both viewports.' },
    ],
    ruleIds: ['CC-QA-001'],
    affectedPages: ['/app/chat', '/app/companions', '/app/intelligence', '/app/your-time', '/app/timing/*', '/app/reports', '/app/profiles', '/app/store', '/'],
    sourceFiles: ['components/app/ChatWorkspace.tsx', 'components/app/intelligence/ChartIntelligenceWorkspace.tsx', 'components/instantClarity/InstantClarityPage.tsx', 'components/Home22CopyLandingPage.tsx'],
    consumerCount: 10,
    consumerFiles: ['components/app/AppRoutes.tsx'],
    previewKey: 'page-preview',
    routePath: '/app/intelligence?preview=1',
    screenshotSlug: 'app-intelligence',
    openIssues: ['Not yet visually verified in headless Chromium'],
  },
];

const SEED_HISTORY: DesignDecisionRecord[] = [
  {
    id: 'dec-seed-1',
    itemId: 'fnd-palette',
    familyId: 'fam-foundations-palette',
    previousStatus: 'unreviewed',
    newStatus: 'approved',
    reviewedRevision: 1,
    selectedVariantId: 'contemporary-royal',
    feedback: 'Imported from DESIGN_CHANGE_REGISTER.md — Contemporary Royal palette & material tokens.',
    actor: 'Historical Register',
    timestamp: '2026-12-12T00:00:00.000Z',
    registryVersion: 1,
    source: 'repo_seed',
  },
  {
    id: 'dec-seed-2',
    itemId: 'cmp-buttons',
    familyId: 'fam-comp-buttons',
    previousStatus: 'unreviewed',
    newStatus: 'approved',
    reviewedRevision: 1,
    selectedVariantId: 'canonical-four-roles',
    feedback: 'Imported from DESIGN_CHANGE_REGISTER.md — Canonical 4-role button hierarchy.',
    actor: 'Historical Register',
    timestamp: '2026-12-12T00:00:00.000Z',
    registryVersion: 1,
    source: 'repo_seed',
  },
  {
    id: 'dec-seed-3',
    itemId: 'cmp-cards',
    familyId: 'fam-comp-cards',
    previousStatus: 'unreviewed',
    newStatus: 'approved',
    reviewedRevision: 1,
    selectedVariantId: 'three-card-families',
    feedback: 'Imported from DESIGN_CHANGE_REGISTER.md — Functional, Immersive, and ObsidianBrassTextPlate card families.',
    actor: 'Historical Register',
    timestamp: '2026-12-12T00:00:00.000Z',
    registryVersion: 1,
    source: 'repo_seed',
  },
  {
    id: 'dec-seed-4',
    itemId: 'pg-videos',
    familyId: 'fam-page-core',
    previousStatus: 'unreviewed',
    newStatus: 'approved',
    reviewedRevision: 1,
    selectedVariantId: 'videos-current',
    feedback: 'UX-01 mobile optimisation + UI-001/002/003 Discover refinements verified.',
    actor: 'Historical Register',
    timestamp: '2026-12-28T00:00:00.000Z',
    registryVersion: 1,
    source: 'repo_seed',
  },
];

export function createSeedDesignGovernanceRegistry(): DesignGovernanceRegistry {
  const base: DesignGovernanceRegistry = {
    schemaVersion: 1,
    registryVersion: 1,
    updatedAt: '2026-12-29T00:00:00.000Z',
    updatedBy: 'Design Inventory Seed',
    checksum: '',
    families: INITIAL_FAMILIES,
    items: SEED_ITEMS,
    decisionHistory: SEED_HISTORY,
  };
  base.checksum = computeRegistryChecksum(base);
  return base;
}

export const APPROVAL_STATUS_META: Record<
  ApprovalStatus,
  { label: string; badgeClass: string; dotClass: string }
> = {
  approved: {
    label: 'Approved',
    badgeClass: 'bg-[#2D6A4F]/12 text-[#1F4E3A] border-[#2D6A4F]/28',
    dotClass: 'bg-[#2D6A4F]',
  },
  needs_confirmation: {
    label: 'Needs Confirmation',
    badgeClass: 'bg-[#B8965A]/18 text-[#6A5226] border-[#B8965A]/40',
    dotClass: 'bg-[#B8965A]',
  },
  proposed: {
    label: 'Proposed',
    badgeClass: 'bg-[#3B5998]/10 text-[#2A4270] border-[#3B5998]/25',
    dotClass: 'bg-[#4E6FA8]',
  },
  unreviewed: {
    label: 'Unreviewed',
    badgeClass: 'bg-[#EFEAE0] text-[#5C5449] border-[#3D3830]/18',
    dotClass: 'bg-[#8B8275]',
  },
  revision_requested: {
    label: 'Revision Requested',
    badgeClass: 'bg-[#C46B3B]/14 text-[#823E1B] border-[#C46B3B]/32',
    dotClass: 'bg-[#C46B3B]',
  },
  rejected: {
    label: 'Rejected',
    badgeClass: 'bg-[#7A3E36]/12 text-[#642C25] border-[#7A3E36]/30',
    dotClass: 'bg-[#7A3E36]',
  },
  superseded: {
    label: 'Superseded',
    badgeClass: 'bg-[#EFEAE0]/70 text-[#7A7165] border-[#3D3830]/14',
    dotClass: 'bg-[#A8A095]',
  },
};

export const IMPLEMENTATION_STATUS_LABELS: Record<ImplementationStatus, string> = {
  implemented: 'Implemented',
  partial: 'Partial',
  legacy_mixed: 'Mixed Legacy',
  not_started: 'Not Started',
  specialised: 'Specialised',
};

export const VERIFICATION_STATUS_LABELS: Record<VerificationStatus, string> = {
  unverified: 'Unverified',
  static_pass: 'Static Pass',
  browser_verified_mobile: 'Mobile Verified',
  browser_verified_desktop: 'Desktop Verified',
  browser_verified_both: 'Mobile & Desktop Verified',
};
