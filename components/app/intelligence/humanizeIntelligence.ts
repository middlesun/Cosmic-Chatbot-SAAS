/**
 * Consumer-friendly presentation helpers for Chart Intelligence.
 * Keeps everyday views calm and grounded in plain Jyotish & clear English,
 * while preserving raw kernel/rule/dataset identifiers when Admin Lab Mode is active.
 */

const SOURCE_DATASET_LABELS: Record<string, string> = {
  vedic_calculate: 'Sidereal Birth Chart (D1)',
  saved_profile: 'Saved Birth Chart',
  vargas_d9: 'Navamsa Chart (D9)',
  vargas_d10: 'Dasamsa Chart (D10)',
  vargas_d2: 'Hora Chart (D2)',
  vargas_d3: 'Drekkana Chart (D3)',
  vargas_d4: 'Chaturthamsa Chart (D4)',
  vargas_d7: 'Saptamsa Chart (D7)',
  vargas_d12: 'Dwadasamsa Chart (D12)',
  shadbala: 'Shadbala Planetary Strength',
  ashtakavarga: 'Ashtakavarga Bindu Table',
  bhavabala: 'Bhavabala House Strength',
  dasha: 'Vimshottari Dasha Timeline',
  vimshottari: 'Vimshottari Dasha Timeline',
  transits: 'Planetary Transits (Gochar)',
  gochar: 'Planetary Transits (Gochar)',
  kp: 'KP Stellar & Sub-Lord',
  kp_placidus: 'KP Placidus House Cusps',
  sripati: 'Sripati Bhava Cusps',
  whole_sign: 'Whole-Sign Rashi Frame',
  computed_offline_meeus: 'Deterministic Ephemeris',
};

const CONFLICT_FAMILY_LABELS: Record<string, string> = {
  CF01: 'Dimensional Contrast',
  CF02: 'Positional vs. Quantitative Strength',
  CF03: 'Intrinsic vs. Relational Environment',
  CF04: 'Authority Role vs. Operating Condition',
  CF05: 'Cross-Divisional (D1 vs. D9 / D10)',
  CF06: 'Configuration vs. Participant State',
  CF07: 'Supporting Yoga vs. Constraining Dosha',
  CF08: 'Modification & Mitigation',
  CF09: 'Dispositor & Dependency Chain',
  CF10: 'Functional Lordship vs. Domain Role',
  CF11: 'Cross-System Methodological Contrast',
  CF12: 'Natal Readiness vs. Current Timing',
  CF13: 'Computational & Input Boundary',
  CF14: 'Historical & Contextual Separation',
};

export function titleCaseWords(raw: string): string {
  return raw
    .replace(/_/g, ' ')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function capitalizeSentence(raw: unknown): string {
  const s = String(raw || '').trim();
  if (!s) return '';
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function formatTrustCeiling(raw: unknown, isLabMode = false): string {
  const val = String(raw || '').trim();
  if (!val) return isLabMode ? 'unspecified' : 'Unspecified';
  if (isLabMode) return val;

  const lower = val.toLowerCase();
  if (lower === 'usable' || lower === 'verified' || lower === 'high' || lower === 'strong') {
    return 'Verified';
  }
  if (lower === 'provisional' || lower === 'moderate' || lower === 'sensitive') {
    return 'Provisional';
  }
  if (lower === 'blocked' || lower === 'missing_input' || lower === 'insufficient_inputs') {
    return 'Needs Inputs';
  }
  if (lower === 'snapshot_pending') {
    return 'Preparing';
  }
  if (lower === 'not_applicable') {
    return 'Not Applicable';
  }
  return titleCaseWords(val);
}

export function formatMeasurementState(raw: unknown, isLabMode = false): string {
  const val = String(raw || '').trim();
  if (!val) return isLabMode ? 'missing' : 'Unavailable';
  if (isLabMode) return val;

  const lower = val.toLowerCase();
  if (lower === 'measured') return 'Calculated';
  if (lower === 'provisional') return 'Provisional';
  if (lower === 'missing') return 'Missing Data';
  if (lower === 'not_applicable') return 'Not Applicable';
  return titleCaseWords(val);
}

export function formatSourceDataset(raw: unknown, isLabMode = false): string {
  const val = String(raw || '').trim();
  if (!val) return isLabMode ? 'unknown' : 'Sidereal Birth Chart';
  if (isLabMode) return val;

  return val
    .split(',')
    .map((part) => {
      const token = part.trim();
      if (!token) return '';
      const mapped = SOURCE_DATASET_LABELS[token.toLowerCase()];
      if (mapped) return mapped;
      const vargaMatch = /^vargas_d(\d+)$/i.exec(token);
      if (vargaMatch) return `Divisional Chart (D${vargaMatch[1]})`;
      return titleCaseWords(token);
    })
    .filter(Boolean)
    .join(' · ');
}

export function formatEvidenceCode(code: unknown, isLabMode = false): string | null {
  const val = String(code || '').trim();
  if (!val) return null;
  if (isLabMode) return val;

  // Hide raw internal kernel/rule tokens (e.g. K01_POS_VERIFIED, K01_D9_CORROB, OAR-02, CF01, QS01) in everyday views
  if (/^(K\d{2}|Q\d{2}|QS\d{2}|CF\d{2}|CIR|RER|DM\d{2}|I\d{2}|OAR|PH-|PA-|NC-|AH-|YS-|DS-)/i.test(val)) {
    return null;
  }
  if (val.includes('_')) {
    return titleCaseWords(val);
  }
  return val;
}

export function formatEntityRefHeading(entityRef: unknown, isLabMode = false): string {
  const raw = String(entityRef || '').trim();
  if (!raw) return isLabMode ? 'Analytical Lineage · Entity' : 'Chart Insight';
  if (isLabMode) return `Analytical Lineage · ${raw}`;

  if (raw.startsWith('planet:')) {
    return `Planetary Insight · ${raw.slice(7)}`;
  }
  if (raw.startsWith('house:')) {
    return `House Insight · House ${raw.slice(6)}`;
  }
  if (raw.startsWith('domain:')) {
    return `Life Domain Insight · ${titleCaseWords(raw.slice(7))}`;
  }
  if (raw.startsWith('config:')) {
    return `Yoga & Dosha Insight · ${titleCaseWords(raw.slice(7))}`;
  }
  if (raw.startsWith('ascendant:')) {
    return 'Ascendant (Lagna) Insight';
  }
  if (raw.startsWith('period:')) {
    return `Timing Period · ${titleCaseWords(raw.slice(7))}`;
  }
  if (raw.startsWith('transit:')) {
    return `Sky Transit · ${titleCaseWords(raw.slice(8))}`;
  }
  if (raw.startsWith('phase:')) {
    return `Emergent Life Phase · ${titleCaseWords(raw.slice(6))}`;
  }
  if (raw.startsWith('window:')) {
    return `Candidate Window · ${titleCaseWords(raw.slice(7))}`;
  }
  return `Chart Insight · ${titleCaseWords(raw)}`;
}

export function formatConventionBinding(binding: string, isLabMode = false): string {
  if (isLabMode) return binding;
  return binding
    .replace(/whole_sign/gi, 'Whole-Sign (Rashi)')
    .replace(/sripati/gi, 'Sripati Bhava')
    .replace(/placidus/gi, 'KP Placidus');
}

export function formatMechanismLabel(raw: unknown, isLabMode = false): string {
  const val = String(raw || '').trim();
  if (!val) return isLabMode ? 'Modification Rule' : 'Contextual Mitigation';
  if (isLabMode) return val;

  const lower = val.toLowerCase();
  if (lower.includes('i05') && lower.includes('i06')) {
    return 'Mitigation & Support Review';
  }
  if (lower.includes('i06') || lower.includes('independent_compensation')) {
    return 'Independent Benefic Support';
  }
  if (lower.includes('i05') || lower.includes('cancel')) {
    return 'Qualified Cancellation';
  }
  if (lower === 'dm03' || lower === 'dm04') {
    return 'Dependency Bottleneck';
  }
  return titleCaseWords(val.replace(/^(K\d{2}|I\d{2}|DM\d{2})[\s_:-]*/i, ''));
}

export function formatConflictFamilyLabel(familyId: unknown, isLabMode = false): string {
  const id = String(familyId || '').trim();
  if (!id) return 'Chart Contrast';
  if (isLabMode) return id;
  return CONFLICT_FAMILY_LABELS[id.toUpperCase()] || titleCaseWords(id);
}

export function formatFingerprintBadge(
  rawId: unknown,
  idx: number,
  isLabMode = false
): string {
  const id = String(rawId || '').trim();
  if (isLabMode) return id || `NDS-${idx + 1}`;
  if (!id || /^NDS[-_]?\d+$/i.test(id)) {
    return `Key Pattern ${idx + 1}`;
  }
  return titleCaseWords(id);
}

export function humanizeCopyText(raw: unknown, isLabMode = false): string {
  const text = String(raw || '').trim();
  if (!text) return '';
  if (isLabMode) return text;

  const cleaned = text
    .replace(/\bTarjan\s+SCC\b/gi, 'Mutual Dispositor')
    .replace(/\bTarjan\s+Strongly\s+Connected\s+Cycle\s+Basins?\b/gi, 'Mutual Exchange Loops')
    .replace(/\bTarjan\b/gi, 'Mutual')
    .replace(/\bHerfindahl\s+index\b/gi, 'Concentration measure')
    .replace(/\bHerfindahl\s+concentration\b/gi, 'Dependency concentration')
    .replace(/\bHerfindahl\s+C\s*=/gi, 'Concentration =')
    .replace(/\(I05\/I06\)/gi, '(classical mitigation)')
    .replace(/\(I06\s+compensation\)/gi, '(independent benefic support)')
    .replace(/\(Issue\s*#5\s*\/\s*OAR-02\)/gi, '(classical vs. modern threshold)')
    .replace(/\(Issue\s*#5\s+boundary\)/gi, '(classical vs. modern threshold)')
    .replace(/,\s*(?:QS0[1-6]|Q0[1-8]|CF\d{2}|K0[1-9])\b/gi, '')
    .replace(/\s*\((?:QS0[1-6]|Q0[1-8]|CF\d{2}|K0[1-9]|I0[56])\)/gi, '')
    .replace(/\bQS01\b/gi, 'birth-time window check')
    .replace(/\bQS02\b/gi, 'Mean vs. True node check')
    .replace(/\bQS03\b/gi, 'Shadbala threshold check')
    .replace(/\bQS04\b/gi, 'weighting sensitivity check')
    .replace(/\bQS05\b/gi, 'aggregation method check')
    .replace(/\bQS06\b/gi, 'strict vs. comprehensive check')
    .replace(/\bQ0[1-8]\b/g, 'chart audit')
    .replace(/\(D_S\)/g, '')
    .replace(/\(D_C\)/g, '')
    .replace(/\bK01[–-]K09\s+diagnostics\b/gi, 'full chart calculations')
    .replace(/\bK01[–-]K09\s+rule lineage\b/gi, 'underlying astrological rules')
    .replace(/F\(t\)\s*=\s*\([^)]+\)/gi, 'multi-factor timing corridors')
    .replace(/\bW_core\b/g, 'consistent core')
    .replace(/\bW_envelope\b/g, 'extended window')
    .replace(/\bT01[–-]T08\b/g, 'multi-clock')
    .replace(/\bTPAP\b/g, 'period authority')
    .replace(/\bELPR\b/g, 'emergent life phase')
    .replace(/\bT_S\s*\/\s*T_C\b/g, 'supporting & constraining channels')
    .replace(/\bT0[1-8]\b/g, 'timing stage')
    .replace(/\b(?:7D\s+)?NCI\b/g, 'Nodal Condition')
    .replace(/\b(?:5D\s+)?PHI\b/g, 'Planetary Health')
    .replace(/\b(?:8D\s+)?AHI\b/g, 'Ascendant Vitality')
    .replace(/\b(?:10D\s+)?PAI\b/g, 'Planetary Authority')
    .replace(/\bCIR\b/g, 'contrast signal')
    .replace(/\bOAR-\d+\b/gi, 'calibration check')
    .replace(/\bDiagnostic\s+proxy\s+only;\s*/gi, '')
    .replace(/\bsaved\s+preview\s+chart\s+coordinates\b/gi, 'this chart')
    .replace(/\bnon-collapsed\s+A08\b/gi, 'multi-axis view')
    .replace(/\s{2,}/g, ' ')
    .trim();

  return capitalizeSentence(cleaned);
}
