'use client';

import {
  createContext, useContext, useState, useEffect,
  useCallback, useMemo, useTransition, ReactNode,
} from 'react';

const RTL_LANGS = new Set(['ar', 'he', 'fa', 'ur', 'ps', 'ug', 'yi', 'dv', 'ku', 'sd']);

const LOCALE_MAP: Record<string, string> = {
  fr: 'fr-FR', en: 'en-GB', de: 'de-DE', es: 'es-ES', it: 'it-IT',
  pt: 'pt-PT', nl: 'nl-NL', pl: 'pl-PL', ru: 'ru-RU', ar: 'ar-SA',
  zh: 'zh-CN', ja: 'ja-JP', ko: 'ko-KR', tr: 'tr-TR', sv: 'sv-SE',
  da: 'da-DK', fi: 'fi-FI', nb: 'nb-NO', cs: 'cs-CZ', sk: 'sk-SK',
  hu: 'hu-HU', ro: 'ro-RO', bg: 'bg-BG', hr: 'hr-HR', el: 'el-GR',
  he: 'he-IL', uk: 'uk-UA', vi: 'vi-VN', th: 'th-TH', id: 'id-ID',
};

// Static exchange rates relative to EUR (updated periodically)
export const EXCHANGE_RATES: Record<string, number> = {
  EUR: 1,
  USD: 1.08,
  GBP: 0.86,
  MAD: 10.8,
  DZD: 145,
  TND: 3.35,
  XOF: 655.96,
  CAD: 1.47,
  CHF: 0.94,
  JPY: 162,
  CNY: 7.8,
  INR: 90,
  BRL: 5.5,
  AUD: 1.65,
  SGD: 1.45,
  KRW: 1450,
  TRY: 35,
  NGN: 1650,
  AED: 3.97,
  MXN: 18.5,
};

// Map browser region code → currency
const REGION_TO_CURRENCY: Record<string, string> = {
  US: 'USD', CA: 'CAD', GB: 'GBP', AU: 'AUD', NZ: 'AUD',
  MA: 'MAD', DZ: 'DZD', TN: 'TND',
  SN: 'XOF', CI: 'XOF', ML: 'XOF', BF: 'XOF', NE: 'XOF', BJ: 'XOF', TG: 'XOF', GW: 'XOF',
  CH: 'CHF', JP: 'JPY', CN: 'CNY', KR: 'KRW', IN: 'INR', BR: 'BRL',
  TR: 'TRY', NG: 'NGN', AE: 'AED', MX: 'MXN', SG: 'SGD',
};

function detectCurrency(): string {
  if (typeof navigator === 'undefined') return 'EUR';
  const locale = navigator.language ?? 'fr-FR';
  const parts = locale.split('-');
  const region = parts[1]?.toUpperCase();
  if (region && REGION_TO_CURRENCY[region]) return REGION_TO_CURRENCY[region];
  return 'EUR';
}

export interface I18nContextType {
  lang: string;
  setLang: (lang: string) => void;
  t: (text: string) => string;
  formatCurrency: (cents: number) => string;
  isLoading: boolean;
  currency: string;
  setCurrency: (currency: string) => void;
}

const I18nContext = createContext<I18nContextType>({
  lang: 'fr',
  setLang: () => {},
  t: (text) => text,
  formatCurrency: (cents) => (cents / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' }),
  isLoading: false,
  currency: 'EUR',
  setCurrency: () => {},
});

// Module-level: survives re-renders, cleared only on full page reload
const sessionCache: Record<string, Record<string, string>> = {};

function lsGet(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}
function lsSet(key: string, value: string): void {
  try { localStorage.setItem(key, value); } catch {}
}

// Fetch from static file, then API fallback. Updates sessionCache + localStorage.
async function fetchAndCache(code: string): Promise<Record<string, string> | null> {
  try {
    const res = await fetch(`/locales/${code}.json`);
    if (res.ok) {
      const data: Record<string, string> = await res.json();
      sessionCache[code] = data;
      lsSet(`disciplo_t_${code}`, JSON.stringify(data));
      return data;
    }
  } catch {}
  try {
    const res = await fetch(`/api/translate?lang=${encodeURIComponent(code)}`);
    if (res.ok) {
      const data: Record<string, string> = await res.json();
      sessionCache[code] = data;
      lsSet(`disciplo_t_${code}`, JSON.stringify(data));
      return data;
    }
  } catch {}
  return null;
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState('fr');
  const [translations, setTranslations] = useState<Record<string, string>>({});
  const [isFetching, setIsFetching] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [currency, setCurrencyState] = useState<string>('EUR');

  const isLoading = isFetching || isPending;

  const applyLang = useCallback((code: string, data: Record<string, string>) => {
    startTransition(() => {
      setTranslations(data);
      setLangState(code);
    });
    if (typeof document !== 'undefined') {
      document.documentElement.lang = code;
      document.documentElement.dir = RTL_LANGS.has(code) ? 'rtl' : 'ltr';
    }
    lsSet('disciplo_lang', code);
  }, []);

  const setLang = useCallback(async (newLang: string) => {
    if (newLang === lang) return;
    if (newLang === 'fr') { applyLang('fr', {}); return; }

    // 1. Memory cache → instant, zero UI cost
    if (sessionCache[newLang]) { applyLang(newLang, sessionCache[newLang]); return; }

    // 2. localStorage → instant (synchronous read), background revalidation
    try {
      const raw = lsGet(`disciplo_t_${newLang}`);
      if (raw) {
        const cached: Record<string, string> = JSON.parse(raw);
        sessionCache[newLang] = cached;
        applyLang(newLang, cached);
        fetchAndCache(newLang); // silent background refresh
        return;
      }
    } catch {}

    // 3. Network fetch → show spinner
    setIsFetching(true);
    const data = await fetchAndCache(newLang);
    applyLang(newLang, data ?? {});
    setIsFetching(false);
  }, [lang, applyLang]);

  const setCurrency = useCallback((code: string) => {
    setCurrencyState(code);
    lsSet('disciplo_currency', code);
  }, []);

  useEffect(() => {
    // Restore saved currency or detect from browser
    const savedCurrency = lsGet('disciplo_currency');
    if (savedCurrency && EXCHANGE_RATES[savedCurrency]) {
      setCurrencyState(savedCurrency);
    } else {
      setCurrencyState(detectCurrency());
    }

    const saved = lsGet('disciplo_lang');
    const toPreload = new Set(['en']);
    if (saved && saved !== 'fr') toPreload.add(saved);
    toPreload.forEach(code => {
      if (!sessionCache[code]) {
        // Warm up session cache from localStorage before any fetch
        try {
          const raw = lsGet(`disciplo_t_${code}`);
          if (raw) { sessionCache[code] = JSON.parse(raw); return; }
        } catch {}
        fetchAndCache(code);
      }
    });

    if (saved && saved !== 'fr') setLang(saved);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const t = useCallback((text: string): string => {
    if (!text || lang === 'fr') return text;
    return translations[text] ?? text;
  }, [lang, translations]);

  const formatCurrency = useCallback((cents: number): string => {
    const locale = LOCALE_MAP[lang] ?? 'fr-FR';
    const rate = EXCHANGE_RATES[currency] ?? 1;
    const amount = (cents / 100) * rate;
    return amount.toLocaleString(locale, { style: 'currency', currency });
  }, [lang, currency]);

  const value = useMemo<I18nContextType>(
    () => ({ lang, setLang, t, formatCurrency, isLoading, currency, setCurrency }),
    [lang, setLang, t, formatCurrency, isLoading, currency, setCurrency],
  );

  return (
    <I18nContext.Provider value={value}>
      {children}
    </I18nContext.Provider>
  );
}

export const useI18n = () => useContext(I18nContext);
