const MAX_SAFE_PAISE = 99_999_999_999; // ~₹99.99 crore

const inrWholeFormatter = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const inrDecimalFormatter = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Sanitizes live text input for INR amounts so only valid digits and at most
 * one decimal point with up to two fractional digits remain.
 */
export function sanitizeAmountInput(raw: string): string {
  const cleaned = raw.replace(/[^\d.]/g, '');
  const dotIndex = cleaned.indexOf('.');
  if (dotIndex === -1) {
    return cleaned.slice(0, 9);
  }
  const integerPart = cleaned.slice(0, dotIndex).slice(0, 9);
  const decimalPart = cleaned
    .slice(dotIndex + 1)
    .replace(/\./g, '')
    .slice(0, 2);
  return `${integerPart}.${decimalPart}`;
}

/**
 * Parses a decimal rupee string into integer paise without floating-point drift.
 * Returns null if invalid, zero, or negative.
 */
export function parseRupeesToPaise(raw: string): number | null {
  const trimmed = raw.trim().replace(/[₹,\s]/g, '');
  if (!trimmed) {
    return null;
  }
  if (!/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(trimmed)) {
    return null;
  }

  const [rupeesStr = '0', paiseRaw = ''] = trimmed.split('.');
  const rupees = rupeesStr === '' ? 0 : Number(rupeesStr);
  const paise = Number(paiseRaw.padEnd(2, '0').slice(0, 2));

  if (!Number.isSafeInteger(rupees) || !Number.isSafeInteger(paise)) {
    return null;
  }

  const totalPaise = rupees * 100 + paise;
  if (
    !Number.isSafeInteger(totalPaise) ||
    totalPaise <= 0 ||
    totalPaise > MAX_SAFE_PAISE
  ) {
    return null;
  }

  return totalPaise;
}

/**
 * Converts integer paise back to an editable input string.
 */
export function paiseToRupeesInput(paise: number): string {
  if (!Number.isFinite(paise) || paise <= 0) {
    return '';
  }
  const rounded = Math.round(paise);
  const rupees = Math.floor(rounded / 100);
  const rem = rounded % 100;
  if (rem === 0) {
    return String(rupees);
  }
  return `${rupees}.${String(rem).padStart(2, '0')}`;
}

export interface FormatPaiseOptions {
  showSign?: boolean;
  forceDecimals?: boolean;
  compact?: boolean;
}

/**
 * Formats integer paise to Indian Rupee string (e.g. ₹1,24,500 or ₹1,24,500.50).
 */
export function formatPaise(
  paise: number,
  options?: FormatPaiseOptions
): string {
  const safePaise = Number.isFinite(paise) ? Math.round(paise) : 0;
  const isNegative = safePaise < 0;
  const absPaise = Math.abs(safePaise);

  let sign = '';
  if (isNegative) {
    sign = '-';
  } else if (options?.showSign && absPaise > 0) {
    sign = '+';
  }

  if (options?.compact && absPaise >= 100_000) {
    const rupees = absPaise / 100;
    if (rupees >= 10_000_000) {
      return `${sign}₹${(rupees / 10_000_000).toFixed(1).replace(/\.0$/, '')}Cr`;
    }
    if (rupees >= 100_000) {
      return `${sign}₹${(rupees / 100_000).toFixed(1).replace(/\.0$/, '')}L`;
    }
    if (rupees >= 1_000) {
      return `${sign}₹${(rupees / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
    }
  }

  const rupeesValue = absPaise / 100;
  const hasFractionalPaise = absPaise % 100 !== 0;
  const useDecimals = options?.forceDecimals ?? hasFractionalPaise;

  const formattedNumber = useDecimals
    ? inrDecimalFormatter.format(rupeesValue)
    : inrWholeFormatter.format(rupeesValue);

  return `${sign}₹${formattedNumber}`;
}
