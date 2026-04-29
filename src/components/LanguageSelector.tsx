'use client';

import { useState, useRef, useEffect } from 'react';
import { useI18n } from '@/providers/I18nProvider';

export const LANGUAGES = [
  { code: 'fr', native: 'Français', flag: '🇫🇷' },
  { code: 'en', native: 'English', flag: '🇬🇧' },
  { code: 'es', native: 'Español', flag: '🇪🇸' },
  { code: 'ar', native: 'العربية', flag: '🇸🇦' },
  { code: 'pt', native: 'Português', flag: '🇵🇹' },
  { code: 'ru', native: 'Русский', flag: '🇷🇺' },
  { code: 'de', native: 'Deutsch', flag: '🇩🇪' },
  { code: 'ja', native: '日本語', flag: '🇯🇵' },
  { code: 'ko', native: '한국어', flag: '🇰🇷' },
  { code: 'zh', native: '中文', flag: '🇨🇳' },
  { code: 'it', native: 'Italiano', flag: '🇮🇹' },
  { code: 'tr', native: 'Türkçe', flag: '🇹🇷' },
  { code: 'nl', native: 'Nederlands', flag: '🇳🇱' },
  { code: 'pl', native: 'Polski', flag: '🇵🇱' },
  { code: 'vi', native: 'Tiếng Việt', flag: '🇻🇳' },
  { code: 'id', native: 'Indonesia', flag: '🇮🇩' },
  { code: 'sv', native: 'Svenska', flag: '🇸🇪' },
  { code: 'ro', native: 'Română', flag: '🇷🇴' },
  { code: 'uk', native: 'Українська', flag: '🇺🇦' },
  { code: 'th', native: 'ภาษาไทย', flag: '🇹🇭' },
  { code: 'ms', native: 'Bahasa Melayu', flag: '🇲🇾' },
  { code: 'he', native: 'עברית', flag: '🇮🇱' },
  { code: 'fa', native: 'فارسی', flag: '🇮🇷' },
  { code: 'hi', native: 'हिन्दी', flag: '🇮🇳' },
  { code: 'bn', native: 'বাংলা', flag: '🇧🇩' },
  { code: 'el', native: 'Ελληνικά', flag: '🇬🇷' },
  { code: 'cs', native: 'Čeština', flag: '🇨🇿' },
  { code: 'hu', native: 'Magyar', flag: '🇭🇺' },
  { code: 'da', native: 'Dansk', flag: '🇩🇰' },
  { code: 'fi', native: 'Suomi', flag: '🇫🇮' },
  { code: 'no', native: 'Norsk', flag: '🇳🇴' },
  { code: 'sk', native: 'Slovenčina', flag: '🇸🇰' },
  { code: 'hr', native: 'Hrvatski', flag: '🇭🇷' },
  { code: 'bg', native: 'Български', flag: '🇧🇬' },
  { code: 'lt', native: 'Lietuvių', flag: '🇱🇹' },
  { code: 'lv', native: 'Latviešu', flag: '🇱🇻' },
  { code: 'sr', native: 'Српски', flag: '🇷🇸' },
  { code: 'sl', native: 'Slovenščina', flag: '🇸🇮' },
  { code: 'ur', native: 'اردو', flag: '🇵🇰' },
  { code: 'sw', native: 'Kiswahili', flag: '🇹🇿' },
  { code: 'ca', native: 'Català', flag: '🏴' },
  { code: 'ta', native: 'தமிழ்', flag: '🇮🇳' },
  { code: 'te', native: 'తెలుగు', flag: '🇮🇳' },
  { code: 'mr', native: 'मराठी', flag: '🇮🇳' },
  { code: 'gu', native: 'ગુજરાતી', flag: '🇮🇳' },
  { code: 'pa', native: 'ਪੰਜਾਬੀ', flag: '🇮🇳' },
  { code: 'az', native: 'Azərbaycan', flag: '🇦🇿' },
  { code: 'ka', native: 'ქართული', flag: '🇬🇪' },
  { code: 'hy', native: 'Հայerén', flag: '🇦🇲' },
  { code: 'kk', native: 'Қазақ', flag: '🇰🇿' },
  { code: 'uz', native: "O'zbek", flag: '🇺🇿' },
  { code: 'mn', native: 'Монгол', flag: '🇲🇳' },
  { code: 'km', native: 'ភាសាខ្មែរ', flag: '🇰🇭' },
  { code: 'lo', native: 'ລາວ', flag: '🇱🇦' },
  { code: 'my', native: 'မြန်မာ', flag: '🇲🇲' },
  { code: 'si', native: 'සිංහල', flag: '🇱🇰' },
  { code: 'ne', native: 'नेपाली', flag: '🇳🇵' },
  { code: 'af', native: 'Afrikaans', flag: '🇿🇦' },
  { code: 'sq', native: 'Shqip', flag: '🇦🇱' },
  { code: 'et', native: 'Eesti', flag: '🇪🇪' },
  { code: 'eu', native: 'Euskara', flag: '🏴' },
  { code: 'is', native: 'Íslenska', flag: '🇮🇸' },
  { code: 'mk', native: 'Македонски', flag: '🇲🇰' },
  { code: 'mt', native: 'Malti', flag: '🇲🇹' },
  { code: 'ps', native: 'پښتو', flag: '🇦🇫' },
  { code: 'tl', native: 'Filipino', flag: '🇵🇭' },
  { code: 'gl', native: 'Galego', flag: '🇪🇸' },
  { code: 'ha', native: 'Hausa', flag: '🇳🇬' },
  { code: 'yo', native: 'Yorùbá', flag: '🇳🇬' },
  { code: 'ig', native: 'Igbo', flag: '🇳🇬' },
  { code: 'zu', native: 'isiZulu', flag: '🇿🇦' },
  { code: 'so', native: 'Soomaali', flag: '🇸🇴' },
  { code: 'am', native: 'አማርኛ', flag: '🇪🇹' },
  { code: 'mg', native: 'Malagasy', flag: '🇲🇬' },
  { code: 'jv', native: 'Jawa', flag: '🇮🇩' },
  { code: 'ceb', native: 'Cebuano', flag: '🇵🇭' },
  { code: 'eo', native: 'Esperanto', flag: '🌍' },
];

export default function LanguageSelector({ className = '', dropUp = true }: { className?: string; dropUp?: boolean }) {
  const { lang, setLang, isLoading, t } = useI18n();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const ref = useRef<HTMLDivElement>(null);

  const current = LANGUAGES.find(l => l.code === lang) ?? LANGUAGES[0];

  const filtered = search.trim()
    ? LANGUAGES.filter(l =>
        l.native.toLowerCase().includes(search.toLowerCase()) ||
        l.code.toLowerCase().includes(search.toLowerCase())
      )
    : LANGUAGES;

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
        setSearch('');
      }
    };
    if (open) document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  return (
    <div className={`relative ${className}`} ref={ref}>
      <button
        onClick={() => setOpen(o => !o)}
        className="flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 transition text-sm font-semibold text-gray-700 dark:text-gray-300 flex-shrink-0"
        aria-label={t('Changer de langue')}
        title={t('Changer de langue')}
        disabled={isLoading}
      >
        {isLoading ? (
          <div className="w-4 h-4 border-2 border-[#10B981] border-t-transparent rounded-full animate-spin" />
        ) : (
          <>
            <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8}
                d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129" />
            </svg>
            <span className="text-xs font-bold">{current.code.toUpperCase()}</span>
            <svg className={`w-3 h-3 transition-transform ${open ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
            </svg>
          </>
        )}
      </button>

      {open && (
        <div className={`absolute ${dropUp ? 'bottom-full mb-2' : 'top-full mt-2'} right-0 w-56 bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 z-[9999] overflow-hidden`}>
          {/* Search */}
          <div className="p-2 border-b border-gray-100 dark:border-gray-700">
            <input
              autoFocus
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder={t('Rechercher une langue...')}
              className="w-full px-3 py-1.5 text-xs rounded-lg bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#10B981]"
            />
          </div>

          {/* List */}
          <div className="max-h-60 overflow-y-auto overscroll-contain">
            {filtered.map(l => (
              <button
                key={l.code}
                onClick={() => { setLang(l.code); setOpen(false); setSearch(''); }}
                className={`w-full flex items-center gap-2 px-3 py-2 text-xs text-left hover:bg-gray-50 dark:hover:bg-gray-700/60 transition ${
                  l.code === lang
                    ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 font-bold'
                    : 'text-gray-700 dark:text-gray-300'
                }`}
              >
                <span className="text-sm w-5 text-center">{l.flag}</span>
                <span className="flex-1 font-semibold truncate">{l.native}</span>
                <span className="text-[9px] text-gray-400 uppercase">{l.code}</span>
                {l.code === lang && (
                  <svg className="w-3 h-3 text-emerald-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                )}
              </button>
            ))}
            {filtered.length === 0 && (
              <p className="text-center text-xs text-gray-400 py-4">{t('Aucune langue trouvée')}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
