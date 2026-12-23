export type CurrencyCode = 'USD' | 'SSP' | 'EGP';

const ARABIC_INDIC_MAP: Record<string, string> = {
  '٠': '0',
  '١': '1',
  '٢': '2',
  '٣': '3',
  '٤': '4',
  '٥': '5',
  '٦': '6',
  '٧': '7',
  '٨': '8',
  '٩': '9',
  '۰': '0',
  '۱': '1',
  '۲': '2',
  '۳': '3',
  '۴': '4',
  '۵': '5',
  '۶': '6',
  '۷': '7',
  '۸': '8',
  '۹': '9',
  '٫': '.',
};

const MAX_CANONICAL_LENGTH = 26;

/**
 * Converts Arabic-Indic digits and Arabic decimal separator to standard English digits,
 * strips thousands separators and invalid characters, and preserves a single decimal point.
 */
export function normalizeNumericInput(raw: string): string {
  if (!raw) return '';

  let converted = '';
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (ch in ARABIC_INDIC_MAP) {
      converted += ARABIC_INDIC_MAP[ch];
    } else if (ch >= '0' && ch <= '9') {
      converted += ch;
    } else if (ch === '.') {
      converted += '.';
    }
    // Ignore commas (٬ / ,), spaces, directional marks, currency symbols, letters
  }

  if (!converted) return '';

  // Keep only the first decimal point
  const dotIndex = converted.indexOf('.');
  let intPart = dotIndex === -1 ? converted : converted.slice(0, dotIndex);
  const hasDot = dotIndex !== -1;
  const fracPart =
    dotIndex === -1 ? '' : converted.slice(dotIndex + 1).replace(/\./g, '');

  // Handle leading dot like ".5" -> "0.5"
  if (intPart === '' && hasDot) {
    intPart = '0';
  } else {
    // Strip redundant leading zeros (keep a single "0")
    intPart = intPart.replace(/^0+(?=\d)/, '');
  }

  const combined = hasDot ? `${intPart}.${fracPart}` : intPart;
  return combined.slice(0, MAX_CANONICAL_LENGTH);
}

/**
 * Formats a canonical numeric string (e.g. "1250000.50") with thousands separators
 * while preserving exact trailing dots or zeros as the user types.
 */
export function formatCanonicalWithCommas(canonical: string): string {
  if (!canonical) return '';

  const dotIndex = canonical.indexOf('.');
  const intPart = dotIndex === -1 ? canonical : canonical.slice(0, dotIndex);
  const fracPart = dotIndex === -1 ? null : canonical.slice(dotIndex + 1);

  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return fracPart !== null ? `${formattedInt}.${fracPart}` : formattedInt;
}

/**
 * Counts valid numeric characters (digits + decimal point) before a caret offset.
 */
export function countNumericCharsBefore(text: string, cursorPos: number): number {
  let count = 0;
  const limit = Math.min(cursorPos, text.length);
  for (let i = 0; i < limit; i++) {
    const ch = text[i];
    if (
      (ch >= '0' && ch <= '9') ||
      (ch >= '٠' && ch <= '٩') ||
      (ch >= '۰' && ch <= '۹') ||
      ch === '.' ||
      ch === '٫'
    ) {
      count++;
    }
  }
  return count;
}

/**
 * Finds the caret index in a formatted string that matches N numeric chars before it.
 */
export function findCursorForNumericCount(formatted: string, targetCount: number): number {
  if (targetCount <= 0) return 0;
  let seen = 0;
  for (let i = 0; i < formatted.length; i++) {
    const ch = formatted[i];
    if ((ch >= '0' && ch <= '9') || ch === '.') {
      seen++;
      if (seen === targetCount) {
        return i + 1;
      }
    }
  }
  return formatted.length;
}

/**
 * Exact non-negative decimal backed by BigInt (coef / 10^scale).
 * Prevents floating-point drift and scientific notation on 15+ digit currency values.
 */
interface ExactDecimal {
  coef: bigint;
  scale: number;
}

function parseDecimal(raw: string): ExactDecimal | null {
  const clean = normalizeNumericInput(raw);
  if (!clean || clean === '.') return null;

  const dotIndex = clean.indexOf('.');
  if (dotIndex === -1) {
    return { coef: BigInt(clean), scale: 0 };
  }

  const intPart = clean.slice(0, dotIndex) || '0';
  const fracPart = clean.slice(dotIndex + 1);
  if (!fracPart) {
    return { coef: BigInt(intPart), scale: 0 };
  }

  return {
    coef: BigInt(intPart + fracPart),
    scale: fracPart.length,
  };
}

export function isPositiveRate(raw: string): boolean {
  const dec = parseDecimal(raw);
  return dec !== null && dec.coef > 0n;
}

function pow10(n: number): bigint {
  return 10n ** BigInt(n);
}

/**
 * Computes (numeratorA * numeratorB) / denominator with exact round-half-up
 * to a dynamic display precision suited for both huge and tiny currency amounts.
 */
function mulDivFormat(
  numA: ExactDecimal,
  numB: ExactDecimal,
  den: ExactDecimal
): string {
  if (den.coef === 0n) return '';
  if (numA.coef === 0n || numB.coef === 0n) return '0';

  const numeratorCoef = numA.coef * numB.coef;
  const netScale = numA.scale + numB.scale - den.scale;

  // Choose target decimal precision:
  // Compute high precision first (10 decimal places) then decide optimal display decimals.
  const WORK_DECIMALS = 10;
  const shift = WORK_DECIMALS - netScale;

  let scaledNumerator = numeratorCoef;
  let scaledDenominator = den.coef;

  if (shift >= 0) {
    scaledNumerator *= pow10(shift);
  } else {
    scaledDenominator *= pow10(-shift);
  }

  // Round half up at WORK_DECIMALS
  const quotient = scaledNumerator / scaledDenominator;
  const remainder = scaledNumerator % scaledDenominator;
  const rounded =
    remainder * 2n >= scaledDenominator ? quotient + 1n : quotient;

  if (rounded === 0n) return '0';

  const factor = pow10(WORK_DECIMALS);
  const intPart = rounded / factor;
  const fracBig = rounded % factor;

  // Smart display precision:
  // - >= 1000: up to 2 decimal places (classic financial readability for huge sums)
  // - >= 1: up to 4 decimal places
  // - < 1: up to 6 significant decimal digits (capped at 8 decimals)
  let targetDecimals = 2;
  if (intPart >= 1000n) {
    targetDecimals = 2;
  } else if (intPart >= 1n) {
    targetDecimals = 4;
  } else {
    const fracStrFull = fracBig.toString().padStart(WORK_DECIMALS, '0');
    const firstNonZero = fracStrFull.search(/[1-9]/);
    if (firstNonZero === -1) {
      targetDecimals = 2;
    } else {
      targetDecimals = Math.min(8, firstNonZero + 4);
    }
  }

  const trimShift = WORK_DECIMALS - targetDecimals;
  const trimFactor = pow10(trimShift);
  const finalScaled =
    (rounded % trimFactor) * 2n >= trimFactor
      ? rounded / trimFactor + 1n
      : rounded / trimFactor;

  const finalFactor = pow10(targetDecimals);
  const finalInt = finalScaled / finalFactor;
  const finalFrac = finalScaled % finalFactor;

  if (finalFrac === 0n) {
    return finalInt.toString();
  }

  const fracStr = finalFrac
    .toString()
    .padStart(targetDecimals, '0')
    .replace(/0+$/, '');

  return fracStr ? `${finalInt.toString()}.${fracStr}` : finalInt.toString();
}

const ONE: ExactDecimal = { coef: 1n, scale: 0 };

/**
 * Given the active currency's canonical input and both rates,
 * computes canonical output strings for all three currencies with exact precision.
 */
export function convertAllCurrencies(
  activeCurrency: CurrencyCode | null,
  activeCanonical: string,
  usdToEgpRaw: string,
  usdToSspRaw: string
): Record<CurrencyCode, string> {
  const empty: Record<CurrencyCode, string> = {
    USD: '',
    SSP: '',
    EGP: '',
  };

  if (!activeCurrency || !activeCanonical || activeCanonical === '.') {
    return empty;
  }

  const amount = parseDecimal(activeCanonical);
  if (!amount) {
    return { ...empty, [activeCurrency]: activeCanonical };
  }

  const egpRate = parseDecimal(usdToEgpRaw);
  const sspRate = parseDecimal(usdToSspRaw);
  const hasEgp = egpRate !== null && egpRate.coef > 0n;
  const hasSsp = sspRate !== null && sspRate.coef > 0n;

  const result: Record<CurrencyCode, string> = {
    USD: '',
    SSP: '',
    EGP: '',
    [activeCurrency]: activeCanonical,
  };

  if (activeCurrency === 'USD') {
    if (hasEgp && egpRate) {
      result.EGP = mulDivFormat(amount, egpRate, ONE);
    }
    if (hasSsp && sspRate) {
      result.SSP = mulDivFormat(amount, sspRate, ONE);
    }
  } else if (activeCurrency === 'EGP') {
    if (hasEgp && egpRate) {
      result.USD = mulDivFormat(amount, ONE, egpRate);
      if (hasSsp && sspRate) {
        // Direct cross-rate (egp * sspRate) / egpRate to avoid intermediate rounding
        result.SSP = mulDivFormat(amount, sspRate, egpRate);
      }
    }
  } else if (activeCurrency === 'SSP') {
    if (hasSsp && sspRate) {
      result.USD = mulDivFormat(amount, ONE, sspRate);
      if (hasEgp && egpRate) {
        // Direct cross-rate (ssp * egpRate) / sspRate to avoid intermediate rounding
        result.EGP = mulDivFormat(amount, egpRate, sspRate);
      }
    }
  }

  return result;
}

/**
 * Formats a fetched numeric exchange rate into a clean canonical string (up to 4 decimals).
 */
export function formatFetchedRate(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '';
  return value.toFixed(4).replace(/\.?0+$/, '');
}
