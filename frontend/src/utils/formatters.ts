/**
 * Formats BigInt/string paise into Indian Rupee format
 */
export function formatCurrency(amountPaise: string | number | bigint): string {
  const paise = typeof amountPaise === 'string' ? BigInt(amountPaise) : BigInt(amountPaise);
  const isNegative = paise < 0n;
  const absPaise = isNegative ? -paise : paise;

  const rupees = absPaise / 100n;
  const remainingPaise = absPaise % 100n;

  const rupeesStr = rupees.toString();
  let formattedRupees = '';

  if (rupeesStr.length <= 3) {
    formattedRupees = rupeesStr;
  } else {
    const lastThree = rupeesStr.slice(-3);
    const leading = rupeesStr.slice(0, -3);
    const leadingFormatted = leading.replace(/\B(?=(\d{2})+(?!\d))/g, ',');
    formattedRupees = `${leadingFormatted},${lastThree}`;
  }

  const paiseStr = remainingPaise.toString().padStart(2, '0');
  const prefix = isNegative ? '-₹' : '₹';
  return `${prefix}${formattedRupees}.${paiseStr}`;
}

/**
 * Formats ISO date to readable string
 */
export function formatDate(isoString: string): string {
  if (!isoString) return '';
  const date = new Date(isoString);
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
