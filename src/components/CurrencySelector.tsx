'use client';

import { useState, useRef, useEffect } from 'react';
import { useI18n } from '@/providers/I18nProvider';

export const CURRENCIES = [
  { code: 'EUR', symbol: '€', name: 'Euro', flag: '🇪🇺' },
  { code: 'USD', symbol: '$', name: 'US Dollar', flag: '🇺🇸' },
  { code: 'GBP', symbol: '£', name: 'Pound Sterling', flag: '🇬🇧' },
  { code: 'MAD', symbol: 'د.م', name: 'Dirham marocain', flag: '🇲🇦' },
  { code: 'DZD', symbol: 'د.ج', name: 'Dinar algérien', flag: '🇩🇿' },
  { code: 'TND', symbol: 'د.ت', name: 'Dinar tunisien', flag: '🇹🇳' },
  { code: 'XOF', symbol: 'CFA', name: 'Franc CFA', flag: '🌍' },
  { code: 'CAD', symbol: 'C$', name: 'Dollar canadien', flag: '🇨🇦' },
  { code: 'CHF', symbol: 'Fr', name: 'Franc suisse', flag: '🇨🇭' },
  { code: 'AED', symbol: 'د.إ', name: 'Dirham émirati', flag: '🇦🇪' },
  { code: 'JPY', symbol: '¥', name: 'Yen japonais', flag: '🇯🇵' },
  { code: 'CNY', symbol: '¥', name: 'Yuan chinois', flag: '🇨🇳' },
  { code: 'INR', symbol: '₹', name: 'Roupie indienne', flag: '🇮🇳' },
  { code: 'BRL', symbol: 'R$', name: 'Real brésilien', flag: '🇧🇷' },
  { code: 'AUD', symbol: 'A$', name: 'Dollar australien', flag: '🇦🇺' },
  { code: 'SGD', symbol: 'S$', name: 'Dollar singapourien', flag: '🇸🇬' },
  { code: 'KRW', symbol: '₩', name: 'Won coréen', flag: '🇰🇷' },
  { code: 'TRY', symbol: '₺', name: 'Livre turque', flag: '🇹🇷' },
  { code: 'NGN', symbol: '₦', name: 'Naira nigérian', flag: '🇳🇬' },
  { code: 'MXN', symbol: 'MX$', name: 'Peso mexicain', flag: '🇲🇽' },
];

export default function CurrencySelector({ className = '', dropUp = true }: { className?: string; dropUp?: boolean }) {
  const { currency, setCurrency, t } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const current = CURRENCIES.find(c => c.code === currency) ?? CURRENCIES[0];

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    if (open) document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  return (
    <div className={`relative ${className}`} ref={ref}>
      <button
        onClick={() => setOpen(o => !o)}
        className="flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 transition text-sm font-semibold text-gray-700 dark:text-gray-300 flex-shrink-0"
        aria-label={t('Changer de devise')}
        title={t('Changer de devise')}
      >
        <span className="text-xs font-bold">{current.symbol}</span>
        <span className="text-xs font-bold hidden sm:inline">{current.code}</span>
        <svg className={`w-3 h-3 transition-transform ${open ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && (
        <div className={`absolute ${dropUp ? 'bottom-full mb-2' : 'top-full mt-2'} right-0 w-52 bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 z-[9999] overflow-hidden`}>
          <div className="px-3 py-2 border-b border-gray-100 dark:border-gray-700">
            <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">{t('Devise')}</p>
          </div>
          <div className="max-h-60 overflow-y-auto overscroll-contain">
            {CURRENCIES.map(c => (
              <button
                key={c.code}
                onClick={() => { setCurrency(c.code); setOpen(false); }}
                className={`w-full flex items-center gap-2 px-3 py-2 text-xs text-left hover:bg-gray-50 dark:hover:bg-gray-700/60 transition ${
                  c.code === currency
                    ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 font-bold'
                    : 'text-gray-700 dark:text-gray-300'
                }`}
              >
                <span className="text-sm w-5 text-center">{c.flag}</span>
                <span className="w-8 font-black text-[10px] text-gray-500 dark:text-gray-400">{c.code}</span>
                <span className="flex-1 font-semibold truncate">{c.name}</span>
                <span className="font-black text-gray-400 text-[11px]">{c.symbol}</span>
                {c.code === currency && (
                  <svg className="w-3 h-3 text-emerald-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
