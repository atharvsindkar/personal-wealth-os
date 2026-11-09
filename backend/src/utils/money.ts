/**
 * Financial Precision Utilities for Personal Wealth OS
 *
 * RULES:
 * 1. ZERO floating-point arithmetic on currency amounts.
 * 2. All amounts are represented internally as BigInt paise (1 INR = 100 paise).
 * 3. Indian numbering system formatting: e.g., ₹1,50,000.50
 */

/**
 * Converts a decimal string or number (e.g., "1250.75" or 1250.75) to BigInt paise.
 * Throws on invalid input or sub-paise precision to prevent silent truncation.
 */
export function toPaise(amount: string | number): bigint {
  if (typeof amount === 'number') {
    if (!Number.isFinite(amount)) {
      throw new Error('Invalid financial amount: not a finite number');
    }
    // Round to 2 decimals cleanly via string conversion to avoid IEEE 754 precision issues
    amount = amount.toFixed(2);
  }

  const trimmed = amount.trim();
  if (!trimmed) {
    throw new Error('Empty amount string');
  }

  const isNegative = trimmed.startsWith('-');
  const cleanStr = isNegative ? trimmed.slice(1) : trimmed;

  const parts = cleanStr.split('.');
  if (parts.length > 2) {
    throw new Error(`Malformed amount: ${amount}`);
  }

  const integerPart = parts[0] || '0';
  let fractionalPart = parts[1] || '';

  if (!/^\d+$/.test(integerPart) || (fractionalPart && !/^\d+$/.test(fractionalPart))) {
    throw new Error(`Non-numeric characters in amount: ${amount}`);
  }

  if (fractionalPart.length > 2) {
    throw new Error(`Sub-paise precision not supported (maximum 2 decimal places): ${amount}`);
  }

  // Pad fraction to 2 digits (e.g., "5" -> "50", "" -> "00")
  fractionalPart = fractionalPart.padEnd(2, '0');

  const combinedStr = integerPart + fractionalPart;
  const value = BigInt(combinedStr);

  return isNegative ? -value : value;
}

/**
 * Converts BigInt paise to INR decimal number for display / chart visualization only.
 * DO NOT use this for balance or ledger accounting.
 */
export function paiseToInrNumber(paise: bigint | number): number {
  return Number(paise) / 100;
}

/**
 * Formats BigInt paise into an Indian formatted currency string.
 * Example:
 * 123456789n -> "₹12,34,567.89"
 * -50000n    -> "-₹500.00"
 */
export function formatINR(paise: bigint | number, options?: { showPaise?: boolean }): string {
  const showPaise = options?.showPaise ?? true;
  const bigPaise = typeof paise === 'number' ? BigInt(Math.round(paise)) : paise;

  const isNegative = bigPaise < 0n;
  const absolutePaise = isNegative ? -bigPaise : bigPaise;

  const rupees = absolutePaise / 100n;
  const remainingPaise = absolutePaise % 100n;

  // Format rupees according to Indian numbering format (e.g. 12,34,567)
  const rupeesStr = rupees.toString();
  let formattedRupees = '';

  if (rupeesStr.length <= 3) {
    formattedRupees = rupeesStr;
  } else {
    const lastThree = rupeesStr.slice(-3);
    const leading = rupeesStr.slice(0, -3);
    // Add commas every 2 digits for Indian numbering
    const leadingFormatted = leading.replace(/\B(?=(\d{2})+(?!\d))/g, ',');
    formattedRupees = `${leadingFormatted},${lastThree}`;
  }

  const prefix = isNegative ? '-₹' : '₹';

  if (!showPaise) {
    return `${prefix}${formattedRupees}`;
  }

  const paiseStr = remainingPaise.toString().padStart(2, '0');
  return `${prefix}${formattedRupees}.${paiseStr}`;
}
