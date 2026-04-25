'use client';

import Link from 'next/link';
import { useState, useEffect } from 'react';
import { pageCache } from '@/lib/page-cache';
const CACHE_KEY = '/api/dashboard';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, Legend } from 'recharts';

interface Vault {
  id: string;
  name: string;
  description: string | null;
  balanceInCents: number;
  goalAmount: number;
  lockType: string;
  lockUntilDate: string | null;
  isActive: boolean;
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
  subscriptionActive: boolean;
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(() => pageCache.get<DashboardData>(CACHE_KEY));
  const [loading, setLoading] = useState(() => !pageCache.get(CACHE_KEY));
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [vaultName, setVaultName] = useState('');
  const [vaultGoal, setVaultGoal] = useState('');
  const [vaultLockType, setVaultLockType] = useState('goal');
  const [vaultLockDate, setVaultLockDate] = useState('');
  const [vaultUnlockCode, setVaultUnlockCode] = useState('');
  const [creating, setCreating] = useState(false);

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

  useEffect(() => { fetchData(); }, []);

  const formatCurrency = (cents: number) => {
    return (cents / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });
  };

  const handleCreateVault = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vaultName || !vaultGoal || !vaultUnlockCode) return;

    setCreating(true);
    try {
      const res = await fetch('/api/vaults', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: vaultName,
          goalAmount: parseFloat(vaultGoal),
          lockType: vaultLockType,
          lockUntilDate: vaultLockType === 'date' ? vaultLockDate : null,
          unlockCode: vaultUnlockCode,
        }),
      });

      if (res.ok) {
        setVaultName('');
        setVaultGoal('');
        setVaultUnlockCode('');
        setShowCreateModal(false);
        fetchData();
      }
    } catch {
      // Erreur silencieuse
    } finally {
      setCreating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-10 h-10 border-4 border-[#10B981] border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const totalSaved = data?.totalSavingsInCents || 0;
  const activeVaults = data?.activeVaults || 0;
  const completedVaults = data?.completedVaults || 0;
  const vaults = data?.vaults || [];
  const recentTransactions = data?.recentTransactions || [];

  return (
    <div className="space-y-8">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-6">
        <div className="bg-gradient-to-br from-rose-600 to-pink-500 rounded-2xl p-4 md:p-8 text-white shadow-card dark:shadow-card-dark hover:shadow-card-hover dark:hover:shadow-card-hover-dark transition-all duration-300 transform hover:scale-105 cursor-pointer overflow-hidden relative">
          <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
          <div className="relative z-10">
            <p className="text-xs md:text-sm font-bold text-white/90">Total épargné</p>
            <p className="text-xl md:text-4xl font-black mt-2 md:mt-4">{formatCurrency(totalSaved)}</p>
          </div>
        </div>
        <div className="bg-gradient-to-br from-blue-600 to-cyan-500 rounded-2xl p-4 md:p-8 text-white shadow-card dark:shadow-card-dark hover:shadow-card-hover dark:hover:shadow-card-hover-dark transition-all duration-300 transform hover:scale-105 cursor-pointer overflow-hidden relative">
          <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
          <div className="relative z-10">
            <p className="text-xs md:text-sm font-bold text-white/90">Coffres actifs</p>
            <p className="text-xl md:text-4xl font-black mt-2 md:mt-4">{activeVaults}</p>
          </div>
        </div>
        <div className="bg-gradient-to-br from-purple-600 to-indigo-500 rounded-2xl p-4 md:p-8 text-white shadow-card dark:shadow-card-dark hover:shadow-card-hover dark:hover:shadow-card-hover-dark transition-all duration-300 transform hover:scale-105 cursor-pointer overflow-hidden relative">
          <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
          <div className="relative z-10">
            <p className="text-xs md:text-sm font-bold text-white/90">Objectif du mois</p>
            <p className="text-xl md:text-4xl font-black mt-2 md:mt-4">{vaults.length > 0 ? formatCurrency(vaults.reduce((s, v) => s + v.goalAmount, 0) - totalSaved) : '0€'}</p>
          </div>
        </div>
        <div className="bg-gradient-to-br from-green-600 to-emerald-500 rounded-2xl p-4 md:p-8 text-white shadow-card dark:shadow-card-dark hover:shadow-card-hover dark:hover:shadow-card-hover-dark transition-all duration-300 transform hover:scale-105 cursor-pointer overflow-hidden relative">
          <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
          <div className="relative z-10">
            <p className="text-xs md:text-sm font-bold text-white/90">Coffres complétés</p>
            <p className="text-xl md:text-4xl font-black mt-2 md:mt-4">{completedVaults}</p>
          </div>
        </div>
      </div>

      {/* Graphique en colonnes */}
      {vaults.length > 0 && (() => {
        const chartData = vaults.map((v, i) => ({
          name: v.name.length > 10 ? v.name.slice(0, 10) + '…' : v.name,
          Épargné: Math.round(v.balanceInCents / 100),
          Objectif: Math.round(v.goalAmount / 100),
          color: ['#10B981', '#F59E0B', '#8B5CF6', '#3B82F6', '#F43F5E'][i % 5],
        }));
        return (
          <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-5 md:p-8 shadow-sm">
            <div className="flex items-center justify-between mb-1">
              <h2 className="text-base md:text-xl font-black text-gray-900 dark:text-white">Épargne vs Objectif</h2>
              <Link href="/dashboard/statistiques" className="text-xs font-bold text-[#10B981] hover:underline">Voir tout →</Link>
            </div>
            <p className="text-sm text-gray-400 mb-5">Progression de chaque coffre</p>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chartData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }} barCategoryGap="30%">
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#6B7280', fontWeight: 700 }} axisLine={false} tickLine={false} />
                <YAxis
                  tickFormatter={v => v >= 1000 ? `${(v / 1000).toFixed(0)}k€` : `${v}€`}
                  tick={{ fontSize: 10, fill: '#9CA3AF' }} axisLine={false} tickLine={false} width={44}
                />
                <Tooltip
                  formatter={(value: number, name: string) => [`${value.toLocaleString('fr-FR')} €`, name]}
                  contentStyle={{ background: '#111827', border: 'none', borderRadius: 12, color: '#fff', fontSize: 12 }}
                  cursor={{ fill: 'rgba(16,185,129,0.07)' }}
                />
                <Legend wrapperStyle={{ fontSize: 12, paddingTop: 10 }} />
                <Bar dataKey="Épargné" radius={[7, 7, 0, 0]} barSize={22}>
                  {chartData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                </Bar>
                <Bar dataKey="Objectif" fill="#E5E7EB" radius={[7, 7, 0, 0]} barSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        );
      })()}

      {/* Coffres Section */}
      <div className="space-y-3">

        {/* Ligne haute — "Mes Coffres" */}
        <div className="overflow-hidden pointer-events-none select-none leading-none">
          <p className="text-[80px] md:text-[130px] font-black uppercase leading-none text-gray-200 dark:text-gray-800 tracking-tighter -mb-2">
            Mes Coffres
          </p>
        </div>

        {/* Cartes — flottent entre les deux lignes de texte */}
        <div className="flex flex-col md:flex-row gap-4 md:gap-6 justify-center relative z-10">
          {vaults.length === 0 && (
            <div className="text-center py-8 text-gray-500 dark:text-gray-400 w-full">
              <p className="text-lg font-bold">Aucun coffre créé</p>
              <p className="text-sm mt-2">Rendez-vous dans <Link href="/dashboard/coffres" className="text-[#10B981] font-bold hover:underline">Mes coffres</Link> pour en créer un.</p>
            </div>
          )}
          {vaults.slice(0, 2).map((vault) => {
            const currentEuros = vault.balanceInCents / 100;
            const goalEuros = vault.goalAmount / 100;
            const percentage = goalEuros > 0 ? Math.min(100, Math.round((currentEuros / goalEuros) * 100)) : 0;
            const isCompleted = currentEuros >= goalEuros && goalEuros > 0;
            return (
              <div key={vault.id} className="w-full md:w-80 bg-white dark:bg-gray-800 border border-yellow-100 dark:border-yellow-900/30 border-l-[3px] border-l-yellow-400 dark:border-l-yellow-500 rounded-2xl p-5 shadow-md hover:shadow-xl transition-all duration-200 relative overflow-hidden">
                {/* Cadenas */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  {isCompleted ? (
                    <svg className="w-32 h-32 text-green-500 opacity-40" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M18 10h-1V7c0-2.76-2.24-5-5-5S7 4.24 7 7h2c0-1.66 1.34-3 3-3s3 1.34 3 3v3H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V12c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm0 0z" />
                    </svg>
                  ) : (
                    <svg className="w-32 h-32 text-red-500 opacity-40" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zM9 8V6c0-1.66 1.34-3 3-3s3 1.34 3 3v2H9z" />
                    </svg>
                  )}
                </div>

                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-[10px] font-black uppercase tracking-widest text-yellow-500">Solo</p>
                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${isCompleted ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400' : 'bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400'}`}>
                      {isCompleted ? '✓ Complété' : 'En cours'}
                    </span>
                  </div>
                  <h3 className="text-lg font-black text-gray-900 dark:text-white truncate mb-4">{vault.name}</h3>
                  <div className="flex items-end justify-between mb-3">
                    <div>
                      <p className="text-[10px] text-gray-400 uppercase font-bold tracking-wide">Épargné</p>
                      <p className="text-2xl font-black text-gray-900 dark:text-white">{formatCurrency(vault.balanceInCents)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] text-gray-400 uppercase font-bold tracking-wide">Objectif</p>
                      <p className="text-sm font-black text-gray-500 dark:text-gray-400">{formatCurrency(vault.goalAmount)}</p>
                    </div>
                  </div>
                  <div className="mb-4">
                    <div className="w-full bg-gray-100 dark:bg-gray-700/60 rounded-full h-2 overflow-hidden">
                      <div className="h-full rounded-full bg-gradient-to-r from-yellow-400 to-amber-400 transition-all duration-500" style={{ width: `${percentage}%` }} />
                    </div>
                    <p className="text-[10px] font-black mt-1 text-right text-yellow-600 dark:text-yellow-500">{percentage}%</p>
                  </div>
                  <Link href="/dashboard/coffres" className="block w-full py-2 rounded-xl font-black text-xs text-center bg-yellow-400 hover:bg-yellow-500 text-black transition-all">
                    Gérer
                  </Link>
                </div>
              </div>
            );
          })}
        </div>

        {/* Ligne basse — "Disciplo" + voir tous */}
        <div className="flex items-end justify-between overflow-hidden -mt-2">
          <p className="text-[80px] md:text-[130px] font-black uppercase leading-none text-gray-200 dark:text-gray-800 tracking-tighter pointer-events-none select-none -mt-2">
            Disciplo
          </p>
          <Link href="/dashboard/coffres" className="text-sm font-bold text-[#10B981] hover:underline mb-4 flex-shrink-0 ml-4">
            Voir tous →
          </Link>
        </div>

      </div>

      {/* Recent Activity */}
      <div>
        <h3 className="text-xl md:text-3xl font-black text-gray-900 dark:text-white mb-4 md:mb-8">Activité récente</h3>
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden shadow-card dark:shadow-card-dark">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-700 dark:to-gray-800 border-b-2 border-gray-300 dark:border-gray-700">
                <tr>
                  <th className="px-4 md:px-8 py-3 md:py-5 text-left text-xs md:text-sm font-black text-gray-900 dark:text-white uppercase tracking-wider">Type</th>
                  <th className="px-4 md:px-8 py-3 md:py-5 text-left text-xs md:text-sm font-black text-gray-900 dark:text-white uppercase tracking-wider">Coffre</th>
                  <th className="px-4 md:px-8 py-3 md:py-5 text-left text-xs md:text-sm font-black text-gray-900 dark:text-white uppercase tracking-wider">Montant</th>
                  <th className="px-4 md:px-8 py-3 md:py-5 text-left text-xs md:text-sm font-black text-gray-900 dark:text-white uppercase tracking-wider">Date</th>
                </tr>
              </thead>
              <tbody>
                {recentTransactions.length === 0 && (
                  <tr><td colSpan={4} className="px-4 md:px-8 py-6 md:py-8 text-center text-gray-400 font-semibold text-sm">Aucune transaction récente</td></tr>
                )}
                {recentTransactions.map((tx, idx) => {
                  const isDeposit = tx.type.toLowerCase() === 'deposit';
                  const amountStr = `${isDeposit ? '+' : '-'}${formatCurrency(tx.amountInCents)}`;
                  return (
                  <tr key={tx.id} className={`border-b border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors ${idx === recentTransactions.length - 1 ? 'border-0' : ''}`}>
                    <td className="px-4 md:px-8 py-3 md:py-5 text-xs md:text-sm">
                      <span className="font-bold text-gray-900 dark:text-white px-2 md:px-4 py-1 md:py-2 rounded-lg bg-gray-100 dark:bg-gray-700">{isDeposit ? 'Dépôt' : ['withdrawal', 'withdraw'].includes(tx.type.toLowerCase()) ? 'Retrait' : tx.type === 'penalty' ? 'Pénalité' : tx.type}</span>
                    </td>
                    <td className="px-4 md:px-8 py-3 md:py-5 text-xs md:text-sm font-semibold text-gray-700 dark:text-gray-300 max-w-[80px] md:max-w-none truncate">{tx.vaultName}</td>
                    <td className={`px-4 md:px-8 py-3 md:py-5 text-sm md:text-lg font-black ${isDeposit ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                      {amountStr}
                    </td>
                    <td className="px-4 md:px-8 py-3 md:py-5 text-xs md:text-sm text-gray-600 dark:text-gray-400 font-semibold">{new Date(tx.createdAt).toLocaleDateString('fr-FR')}</td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Create Vault Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/60 dark:bg-black/80 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white dark:bg-gray-800 rounded-t-2xl sm:rounded-2xl max-w-md w-full p-5 md:p-10 shadow-2xl border border-gray-200 dark:border-gray-700 overflow-y-auto max-h-[92vh]">
            <h3 className="text-2xl md:text-3xl font-black text-gray-900 dark:text-white mb-5 md:mb-8">Nouveau Coffre</h3>
            
            <form onSubmit={handleCreateVault} className="space-y-6">
              <div>
                <label className="block text-sm font-black text-gray-900 dark:text-white mb-3 uppercase tracking-wider">
                  Nom du coffre *
                </label>
                <input
                  type="text"
                  value={vaultName}
                  onChange={(e) => setVaultName(e.target.value)}
                  placeholder="ex: Vacances d'été"
                  className="w-full px-5 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:border-[#10B981] dark:focus:border-[#10B981] focus:ring-2 focus:ring-[#10B981]/20 dark:bg-gray-700 dark:text-white font-semibold transition-all"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-black text-gray-900 dark:text-white mb-3 uppercase tracking-wider">
                  Montant objectif (€) *
                </label>
                <input
                  type="number"
                  value={vaultGoal}
                  onChange={(e) => setVaultGoal(e.target.value)}
                  placeholder="5000"
                  className="w-full px-5 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:border-[#10B981] dark:focus:border-[#10B981] focus:ring-2 focus:ring-[#10B981]/20 dark:bg-gray-700 dark:text-white font-semibold transition-all"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-black text-gray-900 dark:text-white mb-3 uppercase tracking-wider">
                  Type de verrou
                </label>
                <select
                  value={vaultLockType}
                  onChange={(e) => setVaultLockType(e.target.value)}
                  className="w-full px-5 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:border-[#10B981] dark:focus:border-[#10B981] focus:ring-2 focus:ring-[#10B981]/20 dark:bg-gray-700 dark:text-white font-semibold transition-all"
                >
                  <option value="goal">Objectif atteint</option>
                  <option value="date">Date précise</option>
                </select>
              </div>

              {vaultLockType === 'date' && (
                <div>
                  <label className="block text-sm font-black text-gray-900 dark:text-white mb-3 uppercase tracking-wider">
                    Date de déverrouillage
                  </label>
                  <input
                    type="date"
                    value={vaultLockDate}
                    onChange={(e) => setVaultLockDate(e.target.value)}
                    className="w-full px-5 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:border-[#10B981] dark:focus:border-[#10B981] focus:ring-2 focus:ring-[#10B981]/20 dark:bg-gray-700 dark:text-white font-semibold transition-all"
                    required
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-black text-gray-900 dark:text-white mb-3 uppercase tracking-wider">
                  Code de déverrouillage *
                </label>
                <input
                  type="password"
                  value={vaultUnlockCode}
                  onChange={(e) => setVaultUnlockCode(e.target.value)}
                  placeholder="Code secret pour retirer"
                  className="w-full px-5 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:border-[#10B981] dark:focus:border-[#10B981] focus:ring-2 focus:ring-[#10B981]/20 dark:bg-gray-700 dark:text-white font-semibold transition-all"
                  required
                />
              </div>

              <div className="pt-4 flex gap-4">
                <button
                  type="submit"
                  disabled={creating}
                  className="flex-1 px-8 py-4 bg-gradient-to-r from-[#10B981] to-[#FCD34D] text-black font-black rounded-xl hover:shadow-intense dark:hover:shadow-intense-dark transition-all shadow-lg transform hover:scale-105 uppercase tracking-wider disabled:opacity-50"
                >
                  {creating ? 'Création...' : 'Créer le coffre'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 px-8 py-4 border-2 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white font-black rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 transition-all transform hover:scale-105 uppercase tracking-wider"
                >
                  Annuler
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
