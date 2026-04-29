'use client';

import { useState, useEffect } from 'react';
import { pageCache } from '@/lib/page-cache';
const CACHE_KEY = '/api/dashboard';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell, Legend
} from 'recharts';
import { useI18n } from '@/providers/I18nProvider';

interface Vault {
  id: string;
  name: string;
  balanceInCents: number;
  goalAmount: number;
}

interface Transaction {
  id: string;
  type: string;
  amountInCents: number;
  note: string | null;
  createdAt: string;
  vaultName: string;
}

interface DashboardData {
  totalSavingsInCents: number;
  activeVaults: number;
  completedVaults: number;
  vaults: Vault[];
  recentTransactions: Transaction[];
  pendingPenalties: number;
}

interface HistoryPoint {
  date: string;
  balanceInCents: number;
}

const COLORS = ['#10B981', '#F59E0B', '#8B5CF6', '#3B82F6', '#F43F5E', '#06B6D4'];

function fmtShort(cents: number) {
  const v = cents / 100;
  if (v >= 1000) return `${(v / 1000).toFixed(1)}k€`;
  return `${v.toFixed(0)}€`;
}

interface TooltipProps {
  active?: boolean;
  payload?: Array<{ name: string; value: number; color: string }>;
  label?: string;
}

function CustomTooltip({ active, payload, label }: TooltipProps) {
  const { formatCurrency } = useI18n();
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-gray-900 text-white rounded-xl px-4 py-3 shadow-xl text-xs space-y-1">
      {label && <p className="font-black text-gray-300 mb-1">{label}</p>}
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }} className="font-bold">
          {p.name}: {formatCurrency(p.value)}
        </p>
      ))}
    </div>
  );
}

function VaultChartModal({ vault, onClose }: { vault: Vault; onClose: () => void }) {
  const { formatCurrency: fmt } = useI18n();
  const [points, setPoints] = useState<HistoryPoint[]>([]);
  const [goalAmount, setGoalAmount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/vaults/${vault.id}/history`)
      .then(r => r.json())
      .then(d => {
        setPoints(d.points || []);
        setGoalAmount(d.goalAmount || 0);
      })
      .finally(() => setLoading(false));
  }, [vault.id]);

  const pct = goalAmount > 0 ? Math.min(100, Math.round((vault.balanceInCents / goalAmount) * 100)) : 0;

  const chartData = points.map(p => ({
    date: new Date(p.date).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' }),
    Solde: p.balanceInCents,
  }));

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white dark:bg-gray-900 rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden" onClick={e => e.stopPropagation()}>
        <div className="bg-gradient-to-r from-emerald-600 to-emerald-500 px-6 py-5 flex items-center justify-between">
          <div>
            <p className="text-emerald-100 text-xs font-bold uppercase tracking-widest mb-0.5">Évolution</p>
            <h3 className="text-xl font-black text-white">{vault.name}</h3>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/30 transition">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <div className="p-6">
          <div className="grid grid-cols-3 gap-3 mb-6">
            <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-3 text-center">
              <p className="text-xs text-gray-400 font-semibold">Épargné</p>
              <p className="text-base font-black text-emerald-600">{fmt(vault.balanceInCents)}</p>
            </div>
            <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-3 text-center">
              <p className="text-xs text-gray-400 font-semibold">Objectif</p>
              <p className="text-base font-black text-gray-900 dark:text-white">{fmt(goalAmount)}</p>
            </div>
            <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-3 text-center">
              <p className="text-xs text-gray-400 font-semibold">Progression</p>
              <p className="text-base font-black text-blue-600">{pct}%</p>
            </div>
          </div>

          <div className="bg-gray-50 dark:bg-gray-800 rounded-2xl p-4">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Solde au fil du temps</p>
            {loading ? (
              <div className="flex items-center justify-center h-44">
                <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : chartData.length < 2 ? (
              <div className="flex items-center justify-center h-44 text-gray-400 text-sm">
                Pas encore assez de données
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={chartData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }} barSize={20}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#9CA3AF' }} axisLine={false} tickLine={false} />
                  <YAxis tickFormatter={v => fmtShort(v)} tick={{ fontSize: 10, fill: '#9CA3AF' }} axisLine={false} tickLine={false} width={40} />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(16,185,129,0.08)' }} />
                  <Bar dataKey="Solde" fill="#10B981" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
          <p className="text-xs text-gray-400 text-center mt-3">
            Chaque colonne représente le solde à une date donnée
          </p>
        </div>
      </div>
    </div>
  );
}

export default function StatisticsPage() {
  const { t, formatCurrency: fmt } = useI18n();
  const [data, setData] = useState<DashboardData | null>(() => pageCache.get<DashboardData>(CACHE_KEY));
  const [loading, setLoading] = useState(() => !pageCache.get(CACHE_KEY));
  const [selectedVault, setSelectedVault] = useState<Vault | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await fetch('/api/dashboard');
        if (res.ok) {
          const json = await res.json();
          setData(json);
          pageCache.set(CACHE_KEY, json);
        }
      } catch {
        // Erreur silencieuse
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-10 h-10 border-4 border-[#10B981] border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const totalEpargne = data?.totalSavingsInCents || 0;
  const vaults = data?.vaults || [];
  const transactions = data?.recentTransactions || [];
  const penalties = data?.pendingPenalties || 0;

  // Données graphique répartition (solde par coffre)
  const repartitionData = vaults.map((v, i) => ({
    name: v.name.length > 10 ? v.name.slice(0, 10) + '…' : v.name,
    fullName: v.name,
    Solde: v.balanceInCents,
    color: COLORS[i % COLORS.length],
  }));

  // Données graphique progression (épargné vs objectif par coffre)
  const progressionData = vaults.map(v => ({
    name: v.name.length > 10 ? v.name.slice(0, 10) + '…' : v.name,
    fullName: v.name,
    Épargné: v.balanceInCents,
    Objectif: v.goalAmount,
  }));

  const totalGoal = vaults.reduce((a, v) => a + v.goalAmount, 0);
  const progressGlobal = totalGoal > 0 ? Math.min(100, Math.round((totalEpargne / totalGoal) * 100)) : 0;

  return (
    <div className="space-y-8">
      {selectedVault && (
        <VaultChartModal vault={selectedVault} onClose={() => setSelectedVault(null)} />
      )}

      <div>
        <h1 className="text-2xl md:text-4xl font-black text-gray-900 dark:text-white">{t('Statistiques')}</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1 md:mt-2 text-sm md:text-lg">Suivez l&apos;évolution de votre épargne en détail</p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-5">
        <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-2xl p-4 md:p-6 text-white shadow-lg">
          <p className="text-xs md:text-sm font-bold text-white/80">{t('Total épargné')}</p>
          <p className="text-xl md:text-3xl font-black mt-1 md:mt-2">{fmt(totalEpargne)}</p>
        </div>
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl p-4 md:p-6 text-white shadow-lg">
          <p className="text-xs md:text-sm font-bold text-white/80">{t('Coffres actifs')}</p>
          <p className="text-xl md:text-3xl font-black mt-1 md:mt-2">{data?.activeVaults || 0}</p>
        </div>
        <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl p-4 md:p-6 text-white shadow-lg">
          <p className="text-xs md:text-sm font-bold text-white/80">{t('Coffres complétés')}</p>
          <p className="text-xl md:text-3xl font-black mt-1 md:mt-2">{data?.completedVaults || 0}</p>
        </div>
        <div className="bg-gradient-to-br from-amber-500 to-amber-600 rounded-2xl p-4 md:p-6 text-white shadow-lg">
          <p className="text-xs md:text-sm font-bold text-white/80">{t('Pénalités en attente')}</p>
          <p className="text-xl md:text-3xl font-black mt-1 md:mt-2">{penalties}</p>
        </div>
      </div>

      {/* Objectif global */}
      {vaults.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-5 md:p-8 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <h2 className="text-base md:text-lg font-black text-gray-900 dark:text-white">{t('Progression globale')}</h2>
            <span className="text-sm font-black text-[#10B981] bg-emerald-50 dark:bg-emerald-900/30 px-3 py-1 rounded-full">{progressGlobal}% atteint</span>
          </div>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">Objectif total de vos coffres : {fmt(totalGoal)}</p>
          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-5 overflow-hidden">
            <div
              className="bg-gradient-to-r from-[#10B981] to-[#FCD34D] h-full rounded-full transition-all duration-700 relative"
              style={{ width: `${progressGlobal}%` }}
            >
              {progressGlobal > 15 && (
                <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs font-black text-black/70">{fmt(totalEpargne)}</span>
              )}
            </div>
          </div>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-3">Il vous reste <strong className="text-gray-600 dark:text-gray-300">{fmt(totalGoal - totalEpargne)}</strong> pour atteindre tous vos objectifs</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 md:gap-8">

        {/* Graphique répartition — colonnes solde par coffre */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-5 md:p-8 shadow-sm">
          <h2 className="text-base md:text-lg font-black text-gray-900 dark:text-white mb-1">{t('Répartition par coffre')}</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-5">Solde actuel dans chaque coffre</p>

          {vaults.length === 0 ? (
            <div className="flex items-center justify-center h-48 text-gray-400 text-sm">{t('Aucun coffre créé')}</div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={repartitionData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }} barSize={32}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#6B7280', fontWeight: 700 }} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={v => fmtShort(v)} tick={{ fontSize: 10, fill: '#9CA3AF' }} axisLine={false} tickLine={false} width={44} />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(16,185,129,0.08)' }} />
                <Bar dataKey="Solde" radius={[8, 8, 0, 0]}>
                  {repartitionData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Graphique progression — colonnes groupées épargné vs objectif */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-5 md:p-8 shadow-sm">
          <h2 className="text-base md:text-lg font-black text-gray-900 dark:text-white mb-1">{t('Progression par coffre')}</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Épargné vs objectif — <span className="text-emerald-600 dark:text-emerald-400 font-semibold">cliquez pour l&apos;historique</span></p>

          {vaults.length === 0 ? (
            <div className="flex items-center justify-center h-48 text-gray-400 text-sm">{t('Aucun coffre créé')}</div>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={progressionData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }} barSize={18} barCategoryGap="30%">
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#6B7280', fontWeight: 700 }} axisLine={false} tickLine={false} />
                  <YAxis tickFormatter={v => fmtShort(v)} tick={{ fontSize: 10, fill: '#9CA3AF' }} axisLine={false} tickLine={false} width={44} />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(0,0,0,0.04)' }} />
                  <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
                  <Bar dataKey="Épargné" fill="#10B981" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="Objectif" fill="#FCD34D" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
              {/* Boutons pour voir l'historique */}
              <div className="flex flex-wrap gap-2 mt-4">
                {vaults.map((v, i) => (
                  <button
                    key={v.id}
                    onClick={() => setSelectedVault(v)}
                    className="flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full border-2 transition-all hover:scale-105"
                    style={{ borderColor: COLORS[i % COLORS.length], color: COLORS[i % COLORS.length] }}
                  >
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M7 12l3-3 3 3 4-4" />
                    </svg>
                    {v.name}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Derniers mouvements */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-5 md:p-8 shadow-sm">
        <h2 className="text-base md:text-lg font-black text-gray-900 dark:text-white mb-2">{t('Derniers mouvements')}</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-4 md:mb-6">Historique de vos transactions récentes</p>

        {transactions.length === 0 ? (
          <p className="text-center text-gray-400 py-8">{t('Aucune transaction récente')}</p>
        ) : (
          <div className="space-y-3">
            {transactions.map((tx) => {
              const typeLower = tx.type.toLowerCase();
              const isDeposit = typeLower === 'deposit';
              const label = isDeposit ? 'Dépôt' : typeLower === 'withdrawal' || typeLower === 'withdraw' ? 'Retrait' : typeLower === 'penalty' ? 'Pénalité' : tx.type;
              return (
                <div key={tx.id} className="flex items-center justify-between p-3 md:p-4 bg-gray-50 dark:bg-gray-700/30 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700/50 transition">
                  <div className="flex items-center gap-3 md:gap-4 min-w-0">
                    <span className={`w-9 h-9 md:w-10 md:h-10 rounded-xl flex items-center justify-center text-base md:text-lg font-bold flex-shrink-0 ${
                      isDeposit ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600' :
                      typeLower === 'penalty' ? 'bg-red-100 dark:bg-red-900/30 text-red-600' :
                      'bg-orange-100 dark:bg-orange-900/30 text-orange-600'
                    }`}>{label.charAt(0)}</span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-gray-900 dark:text-white">{label}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 truncate">Coffre {tx.vaultName}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={`text-sm font-black ${isDeposit ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500 dark:text-red-400'}`}>
                      {isDeposit ? '+' : '-'}{fmt(tx.amountInCents)}
                    </p>
                    <p className="text-xs text-gray-400">{new Date(tx.createdAt).toLocaleDateString('fr-FR')}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
