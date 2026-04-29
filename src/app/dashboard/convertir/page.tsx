'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useI18n } from '@/providers/I18nProvider';

interface Vault {
  id: string;
  name: string;
  balanceInCents: number;
}

const devises = [
  { code: 'EUR', label: '€ Euro', flag: '🇪🇺' },
  { code: 'USD', label: '$ Dollar US', flag: '🇺🇸' },
  { code: 'MAD', label: 'MAD Dirham Marocain', flag: '🇲🇦' },
  { code: 'GBP', label: '£ Livre Sterling', flag: '🇬🇧' },
  { code: 'CHF', label: 'CHF Franc Suisse', flag: '🇨🇭' },
  { code: 'CAD', label: '$ Dollar Canadien', flag: '🇨🇦' },
  { code: 'JPY', label: '¥ Yen Japonais', flag: '🇯🇵' },
  { code: 'CNY', label: '¥ Yuan Chinois', flag: '🇨🇳' },
  { code: 'AUD', label: '$ Dollar Australien', flag: '🇦🇺' },
  { code: 'NZD', label: '$ Dollar NZ', flag: '🇳🇿' },
  { code: 'AED', label: 'AED Dirham Émirati', flag: '🇦🇪' },
  { code: 'INR', label: '₹ Roupie Indienne', flag: '🇮🇳' },
];

// Taux de repli si l'API échoue
const FALLBACK_RATES: Record<string, number> = {
  EUR: 1, USD: 1.09, MAD: 11.25, GBP: 0.86, CHF: 0.95,
  CAD: 1.48, JPY: 160.5, CNY: 7.85, AUD: 1.65, NZD: 1.82,
  AED: 4.0, INR: 90.5,
};

export default function ConvertirPage() {
  const { t, formatCurrency } = useI18n();
  const [montant, setMontant] = useState('');
  const [deviseDe, setDeviseDe] = useState('EUR');
  const [devisesVers, setDevisesVers] = useState('USD');
  const [resultat, setResultat] = useState<number | null>(null);
  const [vaults, setVaults] = useState<Vault[]>([]);
  const [hasAccess, setHasAccess] = useState<boolean | null>(null);

  // Taux de change en temps réel
  const [rates, setRates] = useState<Record<string, number>>(FALLBACK_RATES);
  const [ratesLoading, setRatesLoading] = useState(true);
  const [ratesDate, setRatesDate] = useState<string | null>(null);
  const [ratesError, setRatesError] = useState(false);

  // Vérification abonnement
  useEffect(() => {
    const checkSubscription = async () => {
      try {
        const res = await fetch('/api/user/subscription');
        if (res.ok) {
          const data = await res.json();
          const status = data.subscription?.status;
          setHasAccess(status === 'active');
        } else {
          setHasAccess(false);
        }
      } catch {
        setHasAccess(false);
      }
    };
    checkSubscription();
  }, []);

  // Récupération des taux en temps réel via Frankfurter (BCE)
  useEffect(() => {
    const fetchRates = async () => {
      setRatesLoading(true);
      setRatesError(false);
      try {
        const res = await fetch('/api/rates');
        if (!res.ok) throw new Error('API error');
        const data = await res.json();
        if (data.error) throw new Error(data.error);
        setRates(data.rates);
        setRatesDate(data.date);
      } catch {
        setRatesError(true);
        setRates(FALLBACK_RATES);
      } finally {
        setRatesLoading(false);
      }
    };
    fetchRates();
  }, []);

  // Chargement des coffres
  useEffect(() => {
    if (!hasAccess) return;
    const fetchVaults = async () => {
      try {
        const res = await fetch('/api/vaults');
        if (res.ok) {
          const data = await res.json();
          setVaults(data.vaults || []);
        }
      } catch {}
    };
    fetchVaults();
  }, [hasAccess]);

  const convertir = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(montant);
    if (!montant || isNaN(num) || num <= 0) return;
    const enEur = num / (rates[deviseDe] ?? 1);
    setResultat(enEur * (rates[devisesVers] ?? 1));
  };

  const swap = () => {
    setDeviseDe(devisesVers);
    setDevisesVers(deviseDe);
    setResultat(null);
  };

  if (hasAccess === null) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="w-10 h-10 border-4 border-[#10B981] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!hasAccess) {
    return (
      <div className="flex flex-col items-center justify-center min-h-96 space-y-6 text-center">
        <div className="w-20 h-20 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center">
          <svg className="w-10 h-10 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
        </div>
        <div>
          <h2 className="text-2xl font-black text-gray-900 dark:text-white mb-2">{t('Fonctionnalité Premium')}</h2>
          <p className="text-gray-600 dark:text-gray-400 max-w-md">
            Le convertisseur de devises est réservé aux abonnés actifs.
          </p>
        </div>
        <Link href="/dashboard/abonnement" className="px-8 py-3 bg-gradient-to-r from-[#10B981] to-[#FCD34D] text-black font-bold rounded-xl hover:shadow-lg transition transform hover:scale-105">
          {t('Voir les abonnements')}
        </Link>
      </div>
    );
  }

  const fromDevise = devises.find(d => d.code === deviseDe);
  const toDevise = devises.find(d => d.code === devisesVers);

  return (
    <div className="space-y-6 md:space-y-8">
      <div>
        <h1 className="text-2xl md:text-4xl font-black text-gray-900 dark:text-white mb-2">{t('Convertisseur de Devises')}</h1>
        <div className="flex items-center gap-2 flex-wrap">
          {ratesLoading ? (
            <span className="flex items-center gap-1.5 text-xs text-gray-400">
              <span className="w-3 h-3 border-2 border-gray-400 border-t-transparent rounded-full animate-spin inline-block" />
              Chargement des taux en direct…
            </span>
          ) : ratesError ? (
            <span className="text-xs text-orange-500 font-semibold">⚠ Taux indicatifs (API indisponible)</span>
          ) : (
            <span className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
              <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse inline-block" />
              Indicatif uniquement · aucun argent n'est transféré{ratesDate ? ` · taux du ${new Date(ratesDate).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}` : ''}
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 md:gap-8">
        {/* Formulaire */}
        <div className="lg:col-span-2 space-y-5 md:space-y-6">
          <form onSubmit={convertir} className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-5 md:p-8 shadow-sm">
            <div className="space-y-5">
              {/* Montant */}
              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-2">{t('Montant')}</label>
                <input
                  type="number"
                  value={montant}
                  onChange={e => { setMontant(e.target.value); setResultat(null); }}
                  placeholder="0,00"
                  min="0"
                  step="any"
                  className="w-full px-4 py-4 text-2xl font-black border-2 border-gray-200 dark:border-gray-600 rounded-xl focus:outline-none focus:border-[#10B981] dark:bg-gray-700 dark:text-white transition"
                />
              </div>

              {/* De / Vers avec bouton swap */}
              <div className="flex items-end gap-3">
                <div className="flex-1">
                  <label className="block text-xs font-black uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-2">{t('De')}</label>
                  <select
                    value={deviseDe}
                    onChange={e => { setDeviseDe(e.target.value); setResultat(null); }}
                    className="w-full px-4 py-3 border-2 border-gray-200 dark:border-gray-600 rounded-xl focus:outline-none focus:border-[#10B981] dark:bg-gray-700 dark:text-white font-bold transition"
                  >
                    {devises.map(d => (
                      <option key={d.code} value={d.code}>{d.flag} {d.code} — {d.label.split(' ').slice(1).join(' ')}</option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={swap}
                  className="mb-0.5 w-11 h-11 flex items-center justify-center rounded-xl border-2 border-gray-200 dark:border-gray-600 hover:border-[#10B981] hover:bg-emerald-50 dark:hover:bg-emerald-950/30 transition text-gray-500 hover:text-[#10B981] flex-shrink-0"
                  title="Inverser"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                  </svg>
                </button>

                <div className="flex-1">
                  <label className="block text-xs font-black uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-2">{t('Vers')}</label>
                  <select
                    value={devisesVers}
                    onChange={e => { setDevisesVers(e.target.value); setResultat(null); }}
                    className="w-full px-4 py-3 border-2 border-gray-200 dark:border-gray-600 rounded-xl focus:outline-none focus:border-[#10B981] dark:bg-gray-700 dark:text-white font-bold transition"
                  >
                    {devises.map(d => (
                      <option key={d.code} value={d.code}>{d.flag} {d.code} — {d.label.split(' ').slice(1).join(' ')}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Taux actuel entre les deux devises */}
              {!ratesLoading && (
                <p className="text-xs text-gray-400 dark:text-gray-500 text-center">
                  1 {deviseDe} = <span className="font-black text-gray-700 dark:text-gray-200">{((rates[devisesVers] ?? 1) / (rates[deviseDe] ?? 1)).toFixed(4)}</span> {devisesVers}
                </p>
              )}

              <button
                type="submit"
                disabled={ratesLoading || !montant}
                className="w-full py-4 bg-gradient-to-r from-[#10B981] to-[#FCD34D] text-black font-black rounded-xl hover:shadow-lg transition transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none text-lg"
              >
                {t('Convertir')}
              </button>

              {/* Résultat */}
              {resultat !== null && (
                <div className="p-6 bg-emerald-50 dark:bg-emerald-950/30 border-2 border-emerald-400 dark:border-emerald-700 rounded-xl text-center">
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">
                    {montant} {fromDevise?.flag} {deviseDe} =
                  </p>
                  <p className="text-4xl font-black text-emerald-600 dark:text-emerald-400">
                    {resultat.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {toDevise?.flag} {devisesVers}
                  </p>
                  {!ratesError && (
                    <p className="text-xs text-gray-400 mt-2">Taux BCE en direct</p>
                  )}
                </div>
              )}
            </div>
          </form>

          {/* Tableau des taux */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-5 md:p-8 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-black text-gray-900 dark:text-white">{t('Taux depuis 1 EUR')}</h3>
              {ratesLoading && <span className="w-4 h-4 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin block" />}
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {devises.map(d => (
                <div
                  key={d.code}
                  onClick={() => { setDevisesVers(d.code); setResultat(null); }}
                  className={`p-3 rounded-xl cursor-pointer border-2 transition hover:border-[#10B981] ${devisesVers === d.code ? 'border-[#10B981] bg-emerald-50 dark:bg-emerald-950/20' : 'border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/50'}`}
                >
                  <p className="text-xs font-bold text-gray-500 dark:text-gray-400">{d.flag} {d.code}</p>
                  <p className="text-base font-black text-gray-900 dark:text-white">
                    {ratesLoading ? '—' : (rates[d.code] ?? 1).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 4 })}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Coffres */}
        <div>
          <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-5 md:p-8 shadow-sm">
            <h3 className="text-lg font-black text-gray-900 dark:text-white mb-4">{t('Vos Coffres')}</h3>
            {vaults.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-4">{t('Aucun coffre créé')}</p>
            ) : (
              <div className="space-y-3">
                {vaults.map(vault => (
                  <button
                    key={vault.id}
                    onClick={() => { setMontant((vault.balanceInCents / 100).toString()); setDeviseDe('EUR'); setResultat(null); }}
                    className="w-full p-4 bg-gradient-to-r from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 border border-blue-200 dark:border-blue-700 rounded-xl hover:shadow-md transition text-left hover:scale-105 transform"
                  >
                    <p className="font-bold text-gray-900 dark:text-white text-sm truncate">{vault.name}</p>
                    <p className="text-lg font-black text-blue-600 dark:text-blue-400">
                      {formatCurrency(vault.balanceInCents)}
                    </p>
                  </button>
                ))}
              </div>
            )}
            <p className="text-xs text-gray-400 mt-4 text-center">Cliquez pour convertir le solde</p>
          </div>
        </div>
      </div>
    </div>
  );
}
