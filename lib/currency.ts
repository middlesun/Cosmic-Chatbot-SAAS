/**
 * CosmicCouncil Canonical USD Currency Presentation Layer
 *
 * Fixed accounting constant (NOT Admin-editable):
 *   1,000 internal integer units = USD $1.00  (1 unit = $0.001)
 *
 * Internal database columns (`users.credits_balance`, `credit_transactions`,
 * `deduct_user_credits`, `grant_user_credits`, `payment_orders`) MUST continue
 * storing pure integer units. Format ONLY at presentation boundaries.
 */

export const INTERNAL_UNITS_PER_USD = 1000 as const;

function toSafeFiniteNumber(raw: number | string | null | undefined): number {
  if (raw === null || raw === undefined || raw === '') return 0;
  const num = typeof raw === 'number' ? raw : Number(raw);
  return Number.isFinite(num) ? num : 0;
}

/**
 * Converts internal integer units to a USD number (1,000 units = $1.00).
 */
export function unitsToUsd(units: number | string | null | undefined): number {
  const safeUnits = toSafeFiniteNumber(units);
  if (safeUnits === 0) return 0;
  return safeUnits / INTERNAL_UNITS_PER_USD;
}

/**
 * Converts a USD amount to rounded internal integer units (never stores floats).
 */
export function usdToUnits(usd: number | string | null | undefined): number {
  const safeUsd = toSafeFiniteNumber(usd);
  if (safeUsd === 0) return 0;
  const rounded = Math.round(safeUsd * INTERNAL_UNITS_PER_USD);
  return Object.is(rounded, -0) ? 0 : rounded;
}

/**
 * Formats a fixed USD price or integer unit amount with 2 decimals: "$9.00", "$45.00".
 *
 * Pass `{ isUsd: true }` when the input is already in major USD dollars (e.g. pack price `45`),
 * otherwise input is treated as internal integer units (e.g. `5000` -> `"$5.00"`).
 */
export function formatFixedUsd(
  amount: number | string | null | undefined,
  options?: { isUsd?: boolean }
): string {
  const usd = options?.isUsd ? toSafeFiniteNumber(amount) : unitsToUsd(amount);
  const abs = Math.abs(usd);
  const formatted = abs.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return usd < 0 && abs >= 0.005 ? `−$${formatted}` : `$${formatted}`;
}

/**
 * Formats a wallet balance or usage-based charge from internal integer units with 3 decimals:
 *   0      -> "$0.000"
 *   1      -> "$0.001"
 *   25     -> "$0.025"
 *   14056  -> "$14.056"
 *   50000  -> "$50.000"
 */
export function formatBalanceUsd(units: number | string | null | undefined): string {
  const safeUnits = Math.round(toSafeFiniteNumber(units));
  const usd = safeUnits / INTERNAL_UNITS_PER_USD;
  const abs = Math.abs(usd);
  const formatted = abs.toLocaleString('en-US', {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  });
  return safeUnits < 0 ? `−$${formatted}` : `$${formatted}`;
}

/**
 * Formats a signed ledger delta:
 *   formatSignedDeltaUsd(-5000, true)  -> "−$5.00"
 *   formatSignedDeltaUsd(-150, false)  -> "−$0.150"
 *   formatSignedDeltaUsd(50000, true)  -> "+$50.00"
 *   formatSignedDeltaUsd(0, false)     -> "$0.000"
 */
export function formatSignedDeltaUsd(
  units: number | string | null | undefined,
  isFixedPrice = false
): string {
  const safeUnits = Math.round(toSafeFiniteNumber(units));
  const decimals = isFixedPrice ? 2 : 3;
  const absFormatted = (Math.abs(safeUnits) / INTERNAL_UNITS_PER_USD).toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  if (safeUnits === 0) return `$${absFormatted}`;
  return safeUnits > 0 ? `+$${absFormatted}` : `−$${absFormatted}`;
}

/**
 * Derives whole/2-decimal savings display metadata for a funding pack from its
 * granted balance units vs. USD checkout price.
 */
export function getFundingPackSavings(creditsUnits: number, usdPrice: number): {
  balanceValueUsd: number;
  savingsUsd: number;
  savingsLabel: string | null;
} {
  const balanceValueUsd = unitsToUsd(creditsUnits);
  const safePrice = toSafeFiniteNumber(usdPrice);
  const rawSavings = Math.max(0, Number((balanceValueUsd - safePrice).toFixed(2)));
  if (rawSavings <= 0.009) {
    return { balanceValueUsd, savingsUsd: 0, savingsLabel: null };
  }
  const labelAmount = Number.isInteger(rawSavings)
    ? `$${rawSavings}`
    : `$${rawSavings.toFixed(2)}`;
  return {
    balanceValueUsd,
    savingsUsd: rawSavings,
    savingsLabel: `Save ${labelAmount}`,
  };
}
