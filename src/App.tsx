import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CurrencyCode,
  convertAllCurrencies,
  isPositiveRate,
} from './utils/numberFormat';
import {
  RateMode,
  fetchUsdToEgpRate,
  loadStoredRates,
  saveEgpRate,
  saveSspRate,
} from './utils/ratesApi';
import { RatesTopBar } from './components/RatesTopBar';
import { CurrencyCard } from './components/CurrencyCard';

interface CurrencyMeta {
  code: CurrencyCode;
  arabicName: string;
  symbol: string;
}

const CURRENCIES: CurrencyMeta[] = [
  { code: 'USD', arabicName: 'دولار أمريكي', symbol: '$' },
  { code: 'SSP', arabicName: 'جنيه جنوب سوداني', symbol: 'SSP' },
  { code: 'EGP', arabicName: 'جنيه مصري', symbol: 'ج.م' },
];

export default function App() {
  const initialRates = useMemo(() => loadStoredRates(), []);

  const [egpRate, setEgpRate] = useState<string>(initialRates.egpRate);
  const [egpMode, setEgpMode] = useState<RateMode>(initialRates.egpMode);
  const [egpUpdatedAt, setEgpUpdatedAt] = useState<string | null>(
    initialRates.egpUpdatedAt
  );
  const [sspRate, setSspRate] = useState<string>(initialRates.sspRate);

  const [isFetching, setIsFetching] = useState<boolean>(false);
  const [fetchError, setFetchError] = useState<boolean>(false);
  const [isOffline, setIsOffline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  const [activeCurrency, setActiveCurrency] = useState<CurrencyCode>('USD');
  const [activeCanonical, setActiveCanonical] = useState<string>('');

  const sspInputRef = useRef<HTMLInputElement | null>(null);
  const isMountedRef = useRef<boolean>(true);
  const requestSeqRef = useRef<number>(0);
  const egpModeRef = useRef<RateMode>(initialRates.egpMode);

  useEffect(() => {
    egpModeRef.current = egpMode;
  }, [egpMode]);

  const runFetchEgpRate = useCallback(async () => {
    const seq = ++requestSeqRef.current;
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setIsOffline(true);
      setIsFetching(false);
      return;
    }

    setIsFetching(true);
    setFetchError(false);

    try {
      const result = await fetchUsdToEgpRate();
      if (!isMountedRef.current || seq !== requestSeqRef.current) return;

      setEgpRate(result.rate);
      setEgpMode('auto');
      setEgpUpdatedAt(result.fetchedAt);
      setFetchError(false);
      setIsOffline(false);
      saveEgpRate(result.rate, 'auto', {
        autoRate: result.rate,
        updatedAt: result.fetchedAt,
      });
    } catch {
      if (!isMountedRef.current || seq !== requestSeqRef.current) return;
      setFetchError(true);
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setIsOffline(true);
      }
    } finally {
      if (isMountedRef.current && seq === requestSeqRef.current) {
        setIsFetching(false);
      }
    }
  }, []);

  // Auto-fetch live USD -> EGP rate on app open
  useEffect(() => {
    isMountedRef.current = true;
    runFetchEgpRate();

    const handleOnline = () => {
      setIsOffline(false);
      if (egpModeRef.current === 'auto') {
        void runFetchEgpRate();
      }
    };
    const handleOffline = () => {
      setIsOffline(true);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      isMountedRef.current = false;
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [runFetchEgpRate]);

  const handleEgpRateChange = useCallback((canonical: string) => {
    // Cancel any in-flight auto-fetch so it cannot overwrite the user's manual edit
    requestSeqRef.current++;
    setIsFetching(false);
    setFetchError(false);
    setEgpRate(canonical);
    setEgpMode('manual');
    saveEgpRate(canonical, 'manual');
  }, []);

  const handleSspRateChange = useCallback((canonical: string) => {
    setSspRate(canonical);
    saveSspRate(canonical);
  }, []);

  const handleRefreshEgp = useCallback(() => {
    void runFetchEgpRate();
  }, [runFetchEgpRate]);

  const handleCurrencyChange = useCallback(
    (currency: CurrencyCode, canonical: string) => {
      setActiveCurrency(currency);
      setActiveCanonical(canonical);
    },
    []
  );

  const handleCurrencyFocus = useCallback(
    (currency: CurrencyCode) => {
      if (currency === activeCurrency) return;
      // Compute the current displayed value of the newly focused currency so editing starts smoothly
      const currentValues = convertAllCurrencies(
        activeCurrency,
        activeCanonical,
        egpRate,
        sspRate
      );
      setActiveCurrency(currency);
      setActiveCanonical(currentValues[currency]);
    },
    [activeCurrency, activeCanonical, egpRate, sspRate]
  );

  const handleClearAll = useCallback(() => {
    setActiveCanonical('');
  }, []);

  const values = useMemo(
    () =>
      convertAllCurrencies(activeCurrency, activeCanonical, egpRate, sspRate),
    [activeCurrency, activeCanonical, egpRate, sspRate]
  );

  const hasAnyAmount =
    values.USD.length > 0 || values.SSP.length > 0 || values.EGP.length > 0;
  const hasSspRate = isPositiveRate(sspRate);

  const focusSspRateInput = useCallback(() => {
    sspInputRef.current?.focus();
    sspInputRef.current?.select();
  }, []);

  return (
    <div
      className="h-dvh w-full overflow-hidden flex flex-col"
      style={{ backgroundColor: 'var(--bg-canvas)' }}
    >
      <RatesTopBar
        egpRate={egpRate}
        egpMode={egpMode}
        egpUpdatedAt={egpUpdatedAt}
        sspRate={sspRate}
        isFetching={isFetching}
        isOffline={isOffline}
        fetchError={fetchError}
        hasAnyAmount={hasAnyAmount}
        sspInputRef={sspInputRef}
        onEgpRateChange={handleEgpRateChange}
        onSspRateChange={handleSspRateChange}
        onRefreshEgp={handleRefreshEgp}
        onClearAllAmounts={handleClearAll}
      />

      <main className="flex-1 min-h-0 w-full px-3 sm:px-5 pt-2.5 sm:pt-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:pb-5 flex flex-col overflow-hidden">
        <div className="max-w-5xl mx-auto w-full flex-1 min-h-0 flex flex-col gap-2.5 sm:gap-3.5">
          {CURRENCIES.map(({ code, arabicName, symbol }) => (
            <CurrencyCard
              key={code}
              currency={code}
              arabicName={arabicName}
              symbol={symbol}
              canonicalValue={values[code]}
              isActive={activeCurrency === code}
              missingRateNote={
                code === 'SSP' && !hasSspRate
                  ? 'أدخل سعر الدولار ← ج. سوداني في الأعلى لتفعيل الحساب'
                  : undefined
              }
              onMissingRateClick={
                code === 'SSP' && !hasSspRate ? focusSspRateInput : undefined
              }
              onFocus={() => handleCurrencyFocus(code)}
              onChangeCanonical={(canonical) =>
                handleCurrencyChange(code, canonical)
              }
              onClearField={handleClearAll}
            />
          ))}
        </div>
      </main>
    </div>
  );
}
