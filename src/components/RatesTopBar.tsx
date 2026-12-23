import React from 'react';
import { RefreshCw, Trash2, WifiOff, AlertCircle } from 'lucide-react';
import {
  formatCanonicalWithCommas,
  isPositiveRate,
  normalizeNumericInput,
} from '../utils/numberFormat';
import { RateMode, formatLastUpdated } from '../utils/ratesApi';

interface RatesTopBarProps {
  egpRate: string;
  egpMode: RateMode;
  egpUpdatedAt: string | null;
  sspRate: string;
  isFetching: boolean;
  isOffline: boolean;
  fetchError: boolean;
  hasAnyAmount: boolean;
  sspInputRef: React.RefObject<HTMLInputElement | null>;
  onEgpRateChange: (canonical: string) => void;
  onSspRateChange: (canonical: string) => void;
  onRefreshEgp: () => void;
  onClearAllAmounts: () => void;
}

export function RatesTopBar({
  egpRate,
  egpMode,
  egpUpdatedAt,
  sspRate,
  isFetching,
  isOffline,
  fetchError,
  hasAnyAmount,
  sspInputRef,
  onEgpRateChange,
  onSspRateChange,
  onRefreshEgp,
  onClearAllAmounts,
}: RatesTopBarProps) {
  const formattedTime = formatLastUpdated(egpUpdatedAt);
  const sspMissing = !isPositiveRate(sspRate);

  const handleRateInput = (
    raw: string,
    callback: (canonical: string) => void
  ) => {
    callback(normalizeNumericInput(raw));
  };

  let statusContent: React.ReactNode;
  if (isOffline) {
    statusContent = (
      <span className="inline-flex items-center gap-1.5 text-[var(--accent-gold-text)] truncate">
        <WifiOff className="w-3.5 h-3.5 shrink-0" />
        <span className="truncate">
          بدون إنترنت
          {formattedTime ? ` · آخر سعر محفوظ (${formattedTime})` : ' · يُستخدم آخر سعر محفوظ'}
        </span>
      </span>
    );
  } else if (fetchError && egpMode === 'auto') {
    statusContent = (
      <span className="inline-flex items-center gap-1.5 text-[var(--accent-gold-text)] truncate">
        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
        <span className="truncate">
          تعذّر التحديث التلقائي
          {formattedTime ? ` · آخر حفظ (${formattedTime})` : ''}
        </span>
      </span>
    );
  } else if (egpMode === 'manual') {
    statusContent = (
      <span className="truncate text-[var(--text-secondary)]">
        <span className="font-semibold text-[var(--accent-gold-text)]">
          سعر المصري معدّل يدويًا
        </span>
        {formattedTime ? (
          <>
            <span className="mx-1.5 opacity-50" aria-hidden="true">
              ·
            </span>
            <span>آخر تحديث تلقائي: {formattedTime}</span>
          </>
        ) : null}
      </span>
    );
  } else if (isFetching && !formattedTime) {
    statusContent = (
      <span className="truncate text-[var(--text-secondary)]">
        جاري تحديث سعر الدولار مقابل المصري…
      </span>
    );
  } else if (formattedTime) {
    statusContent = (
      <span className="truncate text-[var(--text-secondary)]">
        آخر تحديث تلقائي: <span className="font-num">{formattedTime}</span>
      </span>
    );
  } else {
    statusContent = (
      <span className="truncate text-[var(--text-muted)]">
        أدخل أسعار الصرف للتحويل الفوري
      </span>
    );
  }

  return (
    <header className="shrink-0 z-20 w-full select-none">
      {/* Main emerald rate bar */}
      <div
        className="w-full px-3 sm:px-5 pt-2.5 pb-2.5 sm:pt-3 sm:pb-3"
        style={{ backgroundColor: 'var(--bg-header)', color: 'var(--text-header)' }}
      >
        <div className="max-w-5xl mx-auto grid grid-cols-2 gap-2.5 sm:gap-4">
          {/* USD -> EGP */}
          <div className="min-w-0 flex flex-col gap-1">
            <div className="flex items-center justify-between gap-1.5 min-w-0">
              <label
                htmlFor="rate-usd-egp"
                className="text-[11px] sm:text-xs font-semibold truncate text-[var(--text-header-muted)]"
              >
                دولار ← مصري
              </label>
              <span
                className={`text-[10px] sm:text-[11px] font-semibold px-1.5 py-0.5 rounded-md whitespace-nowrap shrink-0 leading-none ${
                  egpMode === 'manual'
                    ? 'bg-[#C89B3C]/25 text-[#F4D99B]'
                    : 'bg-white/14 text-[#DCEFE7]'
                }`}
              >
                {egpMode === 'manual' ? 'يدوي' : 'تلقائي'}
              </span>
            </div>

            <div
              className="flex items-center gap-1 rounded-xl px-2.5 sm:px-3 h-10 sm:h-11 transition-colors border focus-within:bg-[var(--bg-header-field-focus)] focus-within:border-[#C89B3C]"
              style={{
                backgroundColor: 'var(--bg-header-field)',
                borderColor: 'var(--border-header-field)',
              }}
            >
              <input
                id="rate-usd-egp"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                spellCheck={false}
                dir="ltr"
                value={formatCanonicalWithCommas(egpRate)}
                onChange={(e) => handleRateInput(e.target.value, onEgpRateChange)}
                placeholder="0.00"
                aria-label="سعر صرف الدولار مقابل الجنيه المصري"
                className="font-num w-full min-w-0 bg-transparent border-0 outline-none text-right text-sm sm:text-base font-semibold text-white placeholder:text-white/40"
              />
              <button
                type="button"
                onClick={onRefreshEgp}
                disabled={isFetching}
                title="تحديث السعر التلقائي والعودة إليه"
                aria-label="تحديث سعر الدولار مقابل الجنيه المصري"
                className="focus-ring shrink-0 inline-flex items-center justify-center w-8 h-8 -me-1 rounded-lg text-white/85 hover:text-white hover:bg-white/12 active:scale-95 transition-all disabled:opacity-60 cursor-pointer"
              >
                <RefreshCw
                  className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`}
                />
              </button>
            </div>
          </div>

          {/* USD -> SSP */}
          <div className="min-w-0 flex flex-col gap-1">
            <div className="flex items-center justify-between gap-1.5 min-w-0">
              <label
                htmlFor="rate-usd-ssp"
                className="text-[11px] sm:text-xs font-semibold truncate text-[var(--text-header-muted)]"
              >
                دولار ← ج. سوداني
              </label>
              <span className="text-[10px] sm:text-[11px] font-semibold px-1.5 py-0.5 rounded-md whitespace-nowrap shrink-0 leading-none bg-[#C89B3C]/22 text-[#F4D99B]">
                يدوي
              </span>
            </div>

            <div
              className={`flex items-center gap-1 rounded-xl px-2.5 sm:px-3 h-10 sm:h-11 transition-colors border focus-within:bg-[var(--bg-header-field-focus)] focus-within:border-[#C89B3C] ${
                sspMissing ? 'border-[#C89B3C]/70' : ''
              }`}
              style={{
                backgroundColor: 'var(--bg-header-field)',
                borderColor: sspMissing ? undefined : 'var(--border-header-field)',
              }}
            >
              <input
                ref={sspInputRef}
                id="rate-usd-ssp"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                spellCheck={false}
                dir="ltr"
                value={formatCanonicalWithCommas(sspRate)}
                onChange={(e) => handleRateInput(e.target.value, onSspRateChange)}
                placeholder="أدخل السعر"
                aria-label="سعر صرف الدولار مقابل الجنيه الجنوب سوداني"
                className="font-num w-full min-w-0 bg-transparent border-0 outline-none text-right text-sm sm:text-base font-semibold text-white placeholder:text-white/55 placeholder:text-xs sm:placeholder:text-sm"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Thin status bar */}
      <div
        className="w-full px-3 sm:px-5 h-8 sm:h-9 flex items-center border-b"
        style={{
          backgroundColor: 'var(--bg-status)',
          borderColor: 'var(--border-status)',
        }}
      >
        <div className="max-w-5xl mx-auto w-full flex items-center justify-between gap-2 min-w-0 text-[11px] sm:text-xs">
          <div className="min-w-0 flex-1 flex items-center">{statusContent}</div>

          <button
            type="button"
            onClick={onClearAllAmounts}
            disabled={!hasAnyAmount}
            aria-label="مسح جميع المبالغ"
            className="focus-ring shrink-0 inline-flex items-center gap-1 px-2.5 h-6 rounded-md font-semibold whitespace-nowrap transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed text-[var(--btn-text)] hover:bg-black/6 dark:hover:bg-white/8"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>مسح</span>
          </button>
        </div>
      </div>
    </header>
  );
}
