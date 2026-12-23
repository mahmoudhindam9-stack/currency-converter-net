import { formatFetchedRate, isPositiveRate, normalizeNumericInput } from './numberFormat';

export type RateMode = 'auto' | 'manual';

export const STORAGE_KEYS = {
  EGP_RATE: 'currency_conv_usd_egp_rate',
  EGP_MODE: 'currency_conv_usd_egp_mode',
  EGP_AUTO_RATE: 'currency_conv_usd_egp_auto_rate',
  EGP_UPDATED_AT: 'currency_conv_usd_egp_updated_at',
  SSP_RATE: 'currency_conv_usd_ssp_rate',
} as const;

const PRIMARY_URL = 'https://open.er-api.com/v6/latest/USD';
const FALLBACK_URL =
  'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json';

export interface StoredRatesState {
  egpRate: string;
  egpMode: RateMode;
  egpAutoRate: string;
  egpUpdatedAt: string | null;
  sspRate: string;
}

export function loadStoredRates(): StoredRatesState {
  try {
    const rawEgp = localStorage.getItem(STORAGE_KEYS.EGP_RATE) ?? '';
    const rawAuto = localStorage.getItem(STORAGE_KEYS.EGP_AUTO_RATE) ?? '';
    const rawMode = localStorage.getItem(STORAGE_KEYS.EGP_MODE);
    const updatedAt = localStorage.getItem(STORAGE_KEYS.EGP_UPDATED_AT);
    const rawSsp = localStorage.getItem(STORAGE_KEYS.SSP_RATE) ?? '';

    const egpRate = normalizeNumericInput(rawEgp);
    const egpAutoRate = normalizeNumericInput(rawAuto);
    const sspRate = normalizeNumericInput(rawSsp);
    const egpMode: RateMode = rawMode === 'manual' ? 'manual' : 'auto';

    return {
      egpRate: isPositiveRate(egpRate) ? egpRate : '',
      egpMode,
      egpAutoRate: isPositiveRate(egpAutoRate) ? egpAutoRate : '',
      egpUpdatedAt: updatedAt || null,
      sspRate,
    };
  } catch {
    return {
      egpRate: '',
      egpMode: 'auto',
      egpAutoRate: '',
      egpUpdatedAt: null,
      sspRate: '',
    };
  }
}

export function saveEgpRate(
  rate: string,
  mode: RateMode,
  options?: { autoRate?: string; updatedAt?: string }
): void {
  try {
    localStorage.setItem(STORAGE_KEYS.EGP_RATE, rate);
    localStorage.setItem(STORAGE_KEYS.EGP_MODE, mode);
    if (options?.autoRate !== undefined) {
      localStorage.setItem(STORAGE_KEYS.EGP_AUTO_RATE, options.autoRate);
    }
    if (options?.updatedAt !== undefined) {
      localStorage.setItem(STORAGE_KEYS.EGP_UPDATED_AT, options.updatedAt);
    }
  } catch {
    // Storage unavailable (private mode quota); ignore safely
  }
}

export function saveSspRate(rate: string): void {
  try {
    localStorage.setItem(STORAGE_KEYS.SSP_RATE, rate);
  } catch {
    // Storage unavailable; ignore safely
  }
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 7000): Promise<unknown> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return await response.json();
  } finally {
    window.clearTimeout(timer);
  }
}

export interface FetchRateResult {
  rate: string;
  source: 'primary' | 'fallback';
  fetchedAt: string;
}

/**
 * Fetches live USD -> EGP exchange rate from primary API, falling back to jsDelivr CDN API.
 */
export async function fetchUsdToEgpRate(): Promise<FetchRateResult> {
  // Primary: open.er-api.com
  try {
    const data = (await fetchJsonWithTimeout(PRIMARY_URL)) as {
      result?: string;
      rates?: Record<string, number>;
    };
    const egp = data?.rates?.EGP;
    if (typeof egp === 'number' && Number.isFinite(egp) && egp > 0) {
      return {
        rate: formatFetchedRate(egp),
        source: 'primary',
        fetchedAt: new Date().toISOString(),
      };
    }
  } catch {
    // Try fallback source
  }

  // Fallback: @fawazahmed0/currency-api
  const fallbackData = (await fetchJsonWithTimeout(FALLBACK_URL)) as {
    usd?: Record<string, number>;
  };
  const fallbackEgp = fallbackData?.usd?.egp;
  if (
    typeof fallbackEgp === 'number' &&
    Number.isFinite(fallbackEgp) &&
    fallbackEgp > 0
  ) {
    return {
      rate: formatFetchedRate(fallbackEgp),
      source: 'fallback',
      fetchedAt: new Date().toISOString(),
    };
  }

  throw new Error('تعذر جلب سعر الصرف');
}

/**
 * Formats an ISO timestamp into a concise Arabic time label with Western digits.
 */
export function formatLastUpdated(isoString: string | null): string {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';

  const now = new Date();
  const isToday =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  const timeStr = new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(date);

  if (isToday) {
    return `اليوم ${timeStr}`;
  }

  const dateStr = new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
    day: 'numeric',
    month: 'numeric',
  }).format(date);

  return `${dateStr} · ${timeStr}`;
}
