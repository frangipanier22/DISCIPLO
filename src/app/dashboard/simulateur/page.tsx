'use client';

import { useState, useMemo } from 'react';
import { useI18n } from '@/providers/I18nProvider';

type Unit = 'jours' | 'semaines' | 'mois' | 'annees';

function toMois(value: number, unit: Unit): number {
  if (unit === 'jours') return value / 30.44;
  if (unit === 'semaines') return value / 4.345;
  if (unit === 'annees') return value * 12;
  return value;
}

function labelDuree(value: number, unit: Unit): string {
  if (unit === 'jours') return `${value} jour${value > 1 ? 's' : ''}`;
  if (unit === 'semaines') return `${value} semaine${value > 1 ? 's' : ''}`;
  if (unit === 'annees') return `${value} an${value > 1 ? 's' : ''}`;
  const n = Math.round(value);
  if (n >= 12) return `${Math.floor(n / 12)} an${Math.floor(n / 12) > 1 ? 's' : ''}${n % 12 > 0 ? ` ${n % 12} mois` : ''}`;
  return `${n} mois`;
}

const unitConfig: Record<Unit, { label: string; min: number; max: number; step: number }> = {
  jours:    { label: 'Jours',    min: 1,  max: 365,  step: 1 },
  semaines: { label: 'Semaines', min: 1,  max: 260,  step: 1 },
  mois:     { label: 'Mois',     min: 1,  max: 120,  step: 1 },
  annees:   { label: 'Années',   min: 1,  max: 30,   step: 1 },
};

export default function SimulateurPage() {
  const { t, formatCurrency } = useI18n();
  const fmt = (euros: number) => formatCurrency(Math.round(euros * 100));
  const [capital, setCapital] = useState('500');
  const [mensuel, setMensuel] = useState('100');
  const [taux, setTaux] = useState('3');
  const [dureeVal, setDureeVal] = useState('24');
  const [unit, setUnit] = useState<Unit>('mois');

  const cfg = unitConfig[unit];

  const unitLabels: Record<Unit, string> = {
    jours: t('Jours'),
    semaines: t('Semaines'),
    mois: t('Mois'),
    annees: t('Années'),
  };

  const result = useMemo(() => {
    const P = parseFloat(capital) || 0;
    const pmt = parseFloat(mensuel) || 0;
    const r = (parseFloat(taux) || 0) / 100 / 12;
    const rawMois = toMois(parseFloat(dureeVal) || 1, unit);
    const n = Math.max(1, Math.round(rawMois));

    let balance = P;
    let totalInterets = 0;
    for (let m = 1; m <= n; m++) {
      const interet = balance * r;
      totalInterets += interet;
      balance = balance + interet + pmt;
    }
    const totalDepose = P + pmt * n;
    return {
      final: Math.round(balance),
      depose: Math.round(totalDepose),
      interets: Math.round(totalInterets),
      ratio: totalDepose > 0 ? Math.round((totalInterets / totalDepose) * 100) : 0,
      dureeLabel: labelDuree(parseFloat(dureeVal) || 1, unit),
      mois: n,
    };
  }, [capital, mensuel, taux, dureeVal, unit]);

  const pct = result.final > 0 ? Math.min(100, Math.round((result.interets / result.final) * 100)) : 0;
  const dureeNum = parseFloat(dureeVal) || 1;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-black text-gray-900 dark:text-white">{t("Simulateur d'épargne")}</h1>
        <p className="text-gray-500 text-sm mt-1">Combien vais-je avoir si j&apos;épargne régulièrement ?</p>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-6 space-y-6">

        {/* Capital de départ */}
        <div>
          <div className="flex justify-between items-center mb-2">
            <label className="text-sm font-black text-gray-700 dark:text-gray-300">{t('Capital de départ')}</label>
            <span className="text-lg font-black text-emerald-600">{fmt(parseFloat(capital) || 0)}</span>
          </div>
          <input type="range" min="0" max="10000" step="100" value={capital}
            onChange={e => setCapital(e.target.value)}
            className="w-full accent-[#10B981]" />
          <div className="flex justify-between text-xs text-gray-400 mt-1"><span>0€</span><span>10 000€</span></div>
        </div>

        {/* Épargne périodique */}
        <div>
          <div className="flex justify-between items-center mb-2">
            <label className="text-sm font-black text-gray-700 dark:text-gray-300">{t('Je dépose chaque mois')}</label>
            <span className="text-lg font-black text-emerald-600">{fmt(parseFloat(mensuel) || 0)}</span>
          </div>
          <input type="range" min="0" max="2000" step="10" value={mensuel}
            onChange={e => setMensuel(e.target.value)}
            className="w-full accent-[#10B981]" />
          <div className="flex justify-between text-xs text-gray-400 mt-1"><span>0€</span><span>2 000€/mois</span></div>
        </div>

        {/* Durée avec sélecteur d'unité */}
        <div>
          <div className="flex justify-between items-center mb-2">
            <label className="text-sm font-black text-gray-700 dark:text-gray-300">{t('Pendant')}</label>
            <span className="text-lg font-black text-purple-600">{result.dureeLabel}</span>
          </div>

          {/* Sélecteur d'unité */}
          <div className="flex gap-1 mb-3">
            {(Object.keys(unitConfig) as Unit[]).map(u => (
              <button key={u} onClick={() => {
                setUnit(u);
                // Convertir la durée actuelle vers la nouvelle unité
                const moisActuels = toMois(dureeNum, unit);
                if (u === 'jours') setDureeVal(String(Math.round(moisActuels * 30.44)));
                else if (u === 'semaines') setDureeVal(String(Math.round(moisActuels * 4.345)));
                else if (u === 'mois') setDureeVal(String(Math.round(moisActuels)));
                else if (u === 'annees') setDureeVal(String(Math.max(1, Math.round(moisActuels / 12))));
              }}
                className={`flex-1 py-1.5 text-xs font-black rounded-lg transition-all ${unit === u ? 'bg-purple-600 text-white shadow' : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 hover:bg-purple-100 dark:hover:bg-purple-900/30'}`}
              >
                {unitLabels[u]}
              </button>
            ))}
          </div>

          <input type="range" min={cfg.min} max={cfg.max} step={cfg.step}
            value={Math.min(Math.max(Math.round(dureeNum), cfg.min), cfg.max)}
            onChange={e => setDureeVal(e.target.value)}
            className="w-full accent-purple-500" />
          <div className="flex justify-between text-xs text-gray-400 mt-1">
            <span>1 {unitLabels[unit].toLowerCase().replace('années','an').replace('semaines','semaine').replace('mois','mois').replace('jours','jour')}</span>
            <span>{cfg.max} {unitLabels[unit].toLowerCase()}</span>
          </div>

          {/* Saisie numérique directe */}
          <div className="mt-2 flex items-center gap-2">
            <input
              type="number" min={cfg.min} max={cfg.max} step={cfg.step}
              value={dureeVal}
              onChange={e => {
                const v = Math.min(Math.max(parseInt(e.target.value) || cfg.min, cfg.min), cfg.max);
                setDureeVal(String(v));
              }}
              className="w-20 px-3 py-1.5 text-sm font-black border-2 border-purple-300 dark:border-purple-700 rounded-xl bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:border-purple-500 text-center"
            />
            <span className="text-sm text-gray-500 font-semibold">{unitLabels[unit].toLowerCase()}</span>
            <span className="text-xs text-gray-400 ml-1">({result.mois} versements mensuels)</span>
          </div>
        </div>

        {/* Taux */}
        <div>
          <div className="flex justify-between items-center mb-2">
            <label className="text-sm font-black text-gray-700 dark:text-gray-300">{t("Taux d'intérêt annuel")}</label>
            <span className="text-lg font-black text-amber-500">{taux}%</span>
          </div>
          <input type="range" min="0" max="10" step="0.1" value={taux}
            onChange={e => setTaux(parseFloat(e.target.value).toFixed(1))}
            className="w-full accent-amber-400" />
          <div className="flex justify-between text-xs text-gray-400 mt-1">
            <span>0%</span><span className="text-center">Livret A = 3%</span><span>10%</span>
          </div>
        </div>
      </div>

      {/* Résultat principal */}
      <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-2xl p-6 text-white shadow-lg">
        <p className="text-emerald-100 text-sm font-bold mb-1">Au bout de {result.dureeLabel}, tu auras</p>
        <p className="text-5xl font-black">{fmt(result.final)}</p>
        <div className="mt-5 space-y-2">
          <div className="w-full bg-white/20 rounded-full h-3 overflow-hidden flex">
            <div className="h-full bg-white/70 rounded-l-full transition-all duration-500" style={{ width: `${100 - pct}%` }} />
            <div className="h-full bg-yellow-300 rounded-r-full transition-all duration-500" style={{ width: `${pct}%` }} />
          </div>
          <div className="flex justify-between text-xs text-emerald-100">
            <span><span className="inline-block w-2.5 h-2.5 rounded-sm bg-white/70 mr-1 align-middle" />{t('Argent déposé')} : {fmt(result.depose)}</span>
            <span><span className="inline-block w-2.5 h-2.5 rounded-sm bg-yellow-300 mr-1 align-middle" />{t('Intérêts')} : {fmt(result.interets)}</span>
          </div>
        </div>
      </div>

      {/* Cartes résumé */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4 text-center">
          <p className="text-xs text-gray-500 font-bold mb-1">{t('Total déposé')}</p>
          <p className="text-base font-black text-blue-600">{fmt(result.depose)}</p>
          <p className="text-[10px] text-gray-400 mt-0.5">{result.mois} versements</p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4 text-center">
          <p className="text-xs text-gray-500 font-bold mb-1">{t('Intérêts gagnés')}</p>
          <p className="text-base font-black text-amber-500">{fmt(result.interets)}</p>
          <p className="text-[10px] text-gray-400 mt-0.5">+{result.ratio}% bonus</p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4 text-center">
          <p className="text-xs text-gray-500 font-bold mb-1">{t('Durée')}</p>
          <p className="text-base font-black text-purple-600">{result.dureeLabel}</p>
          <p className="text-[10px] text-gray-400 mt-0.5">{result.mois} mois</p>
        </div>
      </div>

      <p className="text-xs text-gray-400 text-center">
        Simulation à titre indicatif. Les intérêts composés sont calculés mensuellement.
      </p>
    </div>
  );
}
