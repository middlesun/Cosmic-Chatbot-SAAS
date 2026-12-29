#!/usr/bin/env node
/**
 * CosmicCouncil Static Design-System Linter (`npm run ui:lint`)
 *
 * Enforces objective, reliably detectable rules from `docs/DESIGN_CODE.md`
 * using a location-aware ratchet baseline (`scripts/ui-audit-baseline.json`).
 *
 * Design principles:
 * - Raw `<button>` tags are NOT violations (distinguish standard actions from specialized controls).
 * - Translucent media scrims (`bg-black/25`, `bg-black/60`) are NOT violations; only solid
 *   pure-black application surfaces (`bg-black` without alpha, `#000000` in CSS/class strings) are flagged.
 * - Inline exceptions require explicit reason: `cc-ui-ignore: <RULE_ID> -- <reason>`.
 * - Zero external dependencies; safe to run alongside `cf:validate` in low-memory sandboxes.
 */

import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const SCAN_TARGETS = ['App.tsx', 'index.tsx', 'components'];
const EXCLUDED_DIRS = new Set(['node_modules', 'dist', '.git', 'archive', 'scripts', 'docs']);
const BASELINE_PATH = path.join(ROOT, 'scripts', 'ui-audit-baseline.json');
const GOVERNANCE_PATH = path.join(ROOT, 'docs', 'design-governance.json');

const ARGS = new Set(process.argv.slice(2));
const WRITE_BASELINE = ARGS.has('--write-baseline');
const SYNC_CONSUMERS = ARGS.has('--sync-consumers');
const JSON_OUT = ARGS.has('--json');

const PLANET_GLYPHS = '☉☽♂☿♃♀♄☊☋';

// Load approved lint rule keys from governance snapshot (if present)
let approvedLintRuleKeys = null;
if (fs.existsSync(GOVERNANCE_PATH)) {
  try {
    const gov = JSON.parse(fs.readFileSync(GOVERNANCE_PATH, 'utf8'));
    if (Array.isArray(gov.items)) {
      approvedLintRuleKeys = new Set(
        gov.items
          .filter((it) => it.approvalStatus === 'approved' && it.lintRuleKey)
          .map((it) => it.lintRuleKey)
      );
    }
  } catch {
    approvedLintRuleKeys = null;
  }
}

/** Collect `.ts`/`.tsx` files recursively */
function collectFiles(target) {
  const full = path.join(ROOT, target);
  if (!fs.existsSync(full)) return [];
  const stat = fs.statSync(full);
  if (stat.isFile()) return /\.(tsx|ts)$/.test(target) ? [full] : [];
  const out = [];
  for (const entry of fs.readdirSync(full, { withFileTypes: true })) {
    if (EXCLUDED_DIRS.has(entry.name)) continue;
    const child = path.join(full, entry.name);
    if (entry.isDirectory()) out.push(...collectFiles(path.relative(ROOT, child)));
    else if (/\.(tsx|ts)$/.test(entry.name)) out.push(child);
  }
  return out;
}

/** Check whether a line (or previous line) has a documented cc-ui-ignore pragma */
function hasValidIgnore(lines, idx, ruleId) {
  const candidates = [lines[idx] || '', lines[idx - 1] || ''];
  for (const text of candidates) {
    const m = text.match(/cc-ui-ignore:\s*([a-z0-9-_, ]+)\s*--\s*(.+)/i);
    if (m) {
      const ids = m[1].split(/[,\s]+/).map((s) => s.trim().toLowerCase()).filter(Boolean);
      const reason = m[2].replace(/\*\/\}?|\*\/|-->/g, '').trim();
      if (reason.length >= 4 && (ids.includes(ruleId.toLowerCase()) || ids.includes('all'))) {
        return true;
      }
    }
  }
  return false;
}

function isCommentLine(line) {
  const t = line.trim();
  return t.startsWith('//') || t.startsWith('*') || t.startsWith('/*') || t.startsWith('{/*');
}

function normalizeSnippet(s) {
  return s.trim().replace(/\s+/g, ' ').slice(0, 96);
}

/** Build a stable key independent of shifting line numbers */
function violationKey(relPath, rule, snippet) {
  return `${relPath}::${rule}::${normalizeSnippet(snippet)}`;
}

const files = SCAN_TARGETS.flatMap(collectFiles).sort();
const violations = [];
const metrics = {
  filesScanned: files.length,
  appButtonUsages: 0,
  filterChipUsages: 0,
  surfaceCardUsages: 0,
  ccBrassPill: 0,
  ccObsidianBtn: 0,
  ccSmokedGlassBtn: 0,
  ccUtilityPill: 0,
  rawButtonTagsInfo: 0,
  scrimBgBlackAlphaInfo: 0,
};

for (const abs of files) {
  const rel = path.relative(ROOT, abs).replace(/\\/g, '/');
  const raw = fs.readFileSync(abs, 'utf8');
  const lines = raw.split(/\r?\n/);

  // Informational adoption metrics (never fail CI)
  metrics.appButtonUsages += (raw.match(/<AppButton\b/g) || []).length;
  metrics.filterChipUsages += (raw.match(/<FilterChip\b/g) || []).length;
  metrics.surfaceCardUsages += (raw.match(/<SurfaceCard\b/g) || []).length;
  metrics.ccBrassPill += (raw.match(/cc-brass-pill/g) || []).length;
  metrics.ccObsidianBtn += (raw.match(/cc-obsidian-btn/g) || []).length;
  metrics.ccSmokedGlassBtn += (raw.match(/cc-smoked-glass-btn/g) || []).length;
  metrics.ccUtilityPill += (raw.match(/cc-utility-pill/g) || []).length;
  metrics.rawButtonTagsInfo += (raw.match(/<button\b/g) || []).length;
  metrics.scrimBgBlackAlphaInfo += (raw.match(/\bbg-black\/\d+/g) || []).length;

  const isTsx = rel.endsWith('.tsx');

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Check malformed cc-ui-ignore pragmas missing "-- <reason>"
    if (/cc-ui-ignore:/i.test(line) && !/cc-ui-ignore:\s*[a-z0-9-_, ]+\s*--\s*\S{4,}/i.test(line)) {
      violations.push({
        file: rel,
        line: i + 1,
        rule: 'ignore-missing-reason',
        code: 'CC-GOV-002',
        message: 'cc-ui-ignore pragma must include `-- <concise reason>`.',
        snippet: normalizeSnippet(line),
      });
    }

    if (isCommentLine(line)) continue;

    // 1. Raw <select> (CC-COMP-005)
    if (isTsx && /<select\b/.test(line) && !hasValidIgnore(lines, i, 'no-raw-select')) {
      violations.push({
        file: rel,
        line: i + 1,
        rule: 'no-raw-select',
        code: 'CC-COMP-005',
        message: 'Use CustomSelect.tsx instead of raw <select>.',
        snippet: normalizeSnippet(line),
      });
    }

    // 2. Raw <input type="date"> (CC-COMP-005)
    if (
      isTsx &&
      /type\s*=\s*(?:"date"|'date'|\{\s*['"]date['"]\s*\})/.test(line) &&
      !hasValidIgnore(lines, i, 'no-raw-date-input')
    ) {
      violations.push({
        file: rel,
        line: i + 1,
        rule: 'no-raw-date-input',
        code: 'CC-COMP-005',
        message: 'Use CustomDatePicker.tsx instead of raw date input.',
        snippet: normalizeSnippet(line),
      });
    }

    // 3. Solid pure-black surface (CC-VIS-001) — excludes translucent media scrims `bg-black/NN`
    const hasSolidBgBlack = /(?:^|[\s"'`:])bg-black(?![\/\w-])/.test(line);
    const hasHexBlack = /#000000\b/i.test(line);
    if ((hasSolidBgBlack || hasHexBlack) && !hasValidIgnore(lines, i, 'no-pure-black-surface')) {
      violations.push({
        file: rel,
        line: i + 1,
        rule: 'no-pure-black-surface',
        code: 'CC-VIS-001',
        message: 'Avoid solid pure black (#000000 / bg-black) surfaces; use Quiet Obsidian (#0E1114 / #101518 / #25221E). Translucent scrims (bg-black/NN) are permitted.',
        snippet: normalizeSnippet(line),
      });
    }

    // 4. Compact <dl> grid defaulting to 1 column on mobile (CC-RESP-004)
    if (
      isTsx &&
      /<dl\b[^>]*grid-cols-1\b[^>]*sm:grid-cols-2\b/.test(line) &&
      !hasValidIgnore(lines, i, 'compact-dl-mobile-grid')
    ) {
      violations.push({
        file: rel,
        line: i + 1,
        rule: 'compact-dl-mobile-grid',
        code: 'CC-RESP-004',
        message: 'Review <dl> using grid-cols-1 sm:grid-cols-2; compact fact grids should use grid-cols-2 on mobile (or ignore with reason for prose rows).',
        snippet: normalizeSnippet(line),
      });
    }

    // 5. Planet glyph directly touching adjacent label text (CC-VIS-005)
    const glyphTouchRe = new RegExp(`[${PLANET_GLYPHS}][A-Za-z]`);
    if (
      isTsx &&
      glyphTouchRe.test(line) &&
      !hasValidIgnore(lines, i, 'glyph-touching-label')
    ) {
      violations.push({
        file: rel,
        line: i + 1,
        rule: 'glyph-touching-label',
        code: 'CC-VIS-005',
        message: 'Separate planet glyph from label with leadingIcon or flex gap-1.5.',
        snippet: normalizeSnippet(line),
      });
    }

    // 6. Decorative left-side accent border on UI elements (CC-VIS-006)
    // Exempts protected conversation formatting (`MessageThread.tsx`) and editorial `<blockquote>` prose styling.
    const isProtectedChatFile =
      rel === 'components/app/MessageThread.tsx' ||
      rel === 'components/app/ChatWorkspace.tsx' ||
      rel === 'components/app/ChatComposer.tsx';
    const isBlockquoteLine = /<blockquote\b|\[&_blockquote\]/.test(line);
    if (
      isTsx &&
      !isProtectedChatFile &&
      !isBlockquoteLine &&
      /\bborder-l-(?:[2348]|\[\d+px\])/.test(line) &&
      !hasValidIgnore(lines, i, 'no-decorative-left-border')
    ) {
      violations.push({
        file: rel,
        line: i + 1,
        rule: 'no-decorative-left-border',
        code: 'CC-VIS-006',
        message: 'Decorative left-side border highlighting is prohibited across UI elements. Remove it (do not replace with another side stripe); functional indicators require cc-ui-ignore with reason.',
        snippet: normalizeSnippet(line),
      });
    }
  }

  // 6. Multi-line JSX <img> missing alt attribute (CC-INT-004)
  if (isTsx) {
    const imgRe = /<img\b([\s\S]*?)>/g;
    let match;
    while ((match = imgRe.exec(raw)) !== null) {
      const tagBody = match[1];
      const lineIdx = raw.slice(0, match.index).split(/\r?\n/).length - 1;
      if (isCommentLine(lines[lineIdx] || '')) continue;
      if (/\balt\s*=/.test(tagBody) || /\.\.\./.test(tagBody)) continue;
      if (hasValidIgnore(lines, lineIdx, 'img-alt-missing')) continue;
      violations.push({
        file: rel,
        line: lineIdx + 1,
        rule: 'img-alt-missing',
        code: 'CC-INT-004',
        message: '<img> requires descriptive alt text (or alt="" for decorative images).',
        snippet: normalizeSnippet(match[0]),
      });
    }
  }
}

// Separate objective mandatory rules from governance-gated rules (never silently enforce unapproved rules)
const ALWAYS_MANDATORY_RULES = new Set([
  'img-alt-missing',
  'ignore-missing-reason',
  'no-raw-select',
  'no-raw-date-input',
  'no-decorative-left-border',
]);
const activeViolations = [];
const informationalViolations = [];
for (const v of violations) {
  if (ALWAYS_MANDATORY_RULES.has(v.rule) || !approvedLintRuleKeys || approvedLintRuleKeys.has(v.rule)) {
    activeViolations.push(v);
  } else {
    informationalViolations.push(v);
  }
}

if (SYNC_CONSUMERS && fs.existsSync(GOVERNANCE_PATH)) {
  const consumerMap = {
    'cmp-buttons': /\b(AppButton|HOME_BUTTON_STYLES|cc-brass-pill|cc-obsidian-btn|cc-smoked-glass-btn)\b/,
    'cmp-segmented-tabs': /\b(SegmentedControl|SlidingSegmentedControl|ModuleTabBar|FilterChip)\b/,
    'cmp-cards': /\b(SurfaceCard|HomeOverlayTile|HomeProductPackageCard|ObsidianBrassTextPlate|ExperienceCard)\b/,
    'cmp-forms': /\b(CustomSelect|CustomDatePicker|InputSurface|FieldGroup|TactileSwitch)\b/,
    'cmp-overlays': /(Modal|Sheet|Drawer|Popover)\.tsx$/,
    'resp-header-slots': /\b(WhatItMeansBlock|AdaptiveSplitHeader)\b/,
    'resp-fact-grids': /<dl\b[^>]*grid-cols-/,
    'resp-nav-touch': /\bFloatingScrollControls\b/,
    'pat-composer': /\bHomeCouncilQuickAsk\b/,
    'fnd-soft-glass-orbs': /\bcc-glass-orb/,
  };
  const consumerSets = {};
  for (const k of Object.keys(consumerMap)) consumerSets[k] = new Set();
  for (const abs of files) {
    const rel = path.relative(ROOT, abs).replace(/\\/g, '/');
    const txt = fs.readFileSync(abs, 'utf8');
    for (const [id, re] of Object.entries(consumerMap)) {
      if (id === 'cmp-overlays' ? re.test(rel) : re.test(txt)) {
        consumerSets[id].add(rel);
      }
    }
  }
  const gov = JSON.parse(fs.readFileSync(GOVERNANCE_PATH, 'utf8'));
  for (const item of gov.items || []) {
    if (consumerSets[item.id]) {
      const list = Array.from(consumerSets[item.id]).sort();
      item.consumerCount = list.length;
      item.consumerFiles = list.slice(0, 12);
    }
  }
  fs.writeFileSync(GOVERNANCE_PATH, JSON.stringify(gov, null, 2) + '\n', 'utf8');
  console.log('[ui:lint] Synced live consumer counts & samples -> docs/design-governance.json');
  process.exit(0);
}

// Aggregate by stable location-aware key
const currentCounts = {};
for (const v of activeViolations) {
  const key = violationKey(v.file, v.rule, v.snippet);
  currentCounts[key] = (currentCounts[key] || 0) + 1;
}

if (WRITE_BASELINE) {
  const sortedKeys = Object.keys(currentCounts).sort();
  const ordered = {};
  for (const k of sortedKeys) ordered[k] = currentCounts[k];
  const payload = {
    version: 1,
    generatedAt: new Date().toISOString().slice(0, 10),
    note: 'Location-aware ratchet baseline for scripts/auditDesignSystem.mjs. Only shrink intentionally; never blindly accept new regressions.',
    totalBaselineViolations: activeViolations.length,
    entries: ordered,
  };
  fs.writeFileSync(BASELINE_PATH, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  console.log(`[ui:lint] Baseline written (${activeViolations.length} existing violations tracked) -> scripts/ui-audit-baseline.json`);
  process.exit(0);
}

let baselineEntries = {};
let hasBaseline = false;
if (fs.existsSync(BASELINE_PATH)) {
  hasBaseline = true;
  const parsed = JSON.parse(fs.readFileSync(BASELINE_PATH, 'utf8'));
  baselineEntries = parsed.entries || {};
}

// Ratchet comparison: allow count <= baseline, fail on ANY new key or increased count
const seenCounts = {};
const newViolations = [];
const baselinedViolations = [];
for (const v of activeViolations) {
  const key = violationKey(v.file, v.rule, v.snippet);
  seenCounts[key] = (seenCounts[key] || 0) + 1;
  const allowed = baselineEntries[key] || 0;
  if (seenCounts[key] > allowed) newViolations.push(v);
  else baselinedViolations.push(v);
}

// Identify resolved baseline entries (debt shrunk!)
const resolvedKeys = [];
for (const [key, allowed] of Object.entries(baselineEntries)) {
  if ((currentCounts[key] || 0) < allowed) {
    resolvedKeys.push({ key, before: allowed, after: currentCounts[key] || 0 });
  }
}

const byRule = {};
for (const v of activeViolations) {
  byRule[v.rule] = (byRule[v.rule] || 0) + 1;
}

if (JSON_OUT) {
  console.log(
    JSON.stringify(
      {
        metrics,
        byRule,
        totalViolations: activeViolations.length,
        informationalPendingApproval: informationalViolations.length,
        baselined: baselinedViolations.length,
        newViolations,
        resolvedDebtCount: resolvedKeys.length,
      },
      null,
      2
    )
  );
  process.exit(newViolations.length > 0 ? 1 : 0);
}

console.log(`[ui:lint] Scanned ${metrics.filesScanned} files (baseline: ${hasBaseline ? 'active' : 'none'}, governance: ${approvedLintRuleKeys ? `${approvedLintRuleKeys.size} approved rules` : 'default'})`);
console.log(
  `[ui:lint] Metrics (info only): AppButton=${metrics.appButtonUsages}, FilterChip=${metrics.filterChipUsages}, SurfaceCard=${metrics.surfaceCardUsages}, .cc-brass=${metrics.ccBrassPill}, .cc-obsidian=${metrics.ccObsidianBtn}, .cc-glass=${metrics.ccSmokedGlassBtn}, .cc-utility=${metrics.ccUtilityPill}, raw<button>=${metrics.rawButtonTagsInfo}, translucentScrims=${metrics.scrimBgBlackAlphaInfo}`
);
console.log(
  `[ui:lint] Violations: total=${activeViolations.length} (baselined=${baselinedViolations.length}, new=${newViolations.length}, resolvedDebt=${resolvedKeys.length}, unapprovedInfo=${informationalViolations.length})`
);
if (Object.keys(byRule).length > 0) {
  console.log('[ui:lint] By rule:', JSON.stringify(byRule));
}
if (resolvedKeys.length > 0) {
  console.log(`[ui:lint] Nice! ${resolvedKeys.length} baselined item(s) were fixed. Run \`node scripts/auditDesignSystem.mjs --write-baseline\` to tighten the ratchet.`);
}
if (newViolations.length > 0) {
  console.error('\n[ui:lint] NEW design-system violations detected:');
  for (const v of newViolations.slice(0, 40)) {
    console.error(`  - [${v.code} / ${v.rule}] ${v.file}:${v.line} — ${v.message}`);
    console.error(`      ${v.snippet}`);
  }
  if (newViolations.length > 40) {
    console.error(`  ... and ${newViolations.length - 40} more`);
  }
  process.exit(1);
}
console.log('[ui:lint] PASS — zero new design-system violations.');
