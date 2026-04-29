'use client';

import { useState, useEffect, useCallback, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { pageCache } from '@/lib/page-cache';
import { useI18n } from '@/providers/I18nProvider';
const CACHE_KEY = '/api/user/subscription';

interface Subscription {
  status: string;
  plan: string | null;
  stripeSubscriptionId: string | null;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  createdAt: string;
}

const plans = [
  {
    id: 'pro',
    name: 'Pro',
    price: '9,99€',
    period: '/mois',
    description: 'Pour commencer à épargner avec discipline',
    features: ['Coffres illimités', 'Coffre Fort personnel', 'Pénalité fixe : 3,99€', 'Statistiques complètes', 'Messagerie Disciplo', 'Recherche de membres Disciplo'],
    color: 'from-blue-500 to-blue-700',
    highlight: false,
  },
  {
    id: 'premium',
    name: 'Premium',
    price: '19,99€',
    period: '/mois',
    description: 'La formule complète',
    features: [
      'Coffres illimités',
      'Coffre Fort personnel',
      'Pénalité personnalisable (à partir de 1€)',
      'Convertisseur de devises',
      'Statistiques complètes',
      'Coffres partagés (duo)',
      'Messagerie Disciplo',
    ],
    color: 'from-amber-500 to-amber-700',
    highlight: true,
    badge: 'Populaire',
  },
  {
    id: 'annuel',
    name: 'Annuel',
    price: '80,00€',
    period: '/an',
    description: 'Économisez 30% par rapport au mensuel',
    features: [
      'Coffres illimités',
      'Coffre Fort personnel',
      'Pénalité personnalisable (à partir de 1€)',
      'Convertisseur de devises',
      'Statistiques complètes',
      'Coffres partagés (duo)',
      'Messagerie Disciplo',
    ],
    color: 'from-emerald-500 to-emerald-700',
    highlight: false,
    badge: '-30%',
  },
];

interface Vault {
  id: string;
  name: string;
  partner?: { id: string; name: string | null; email: string } | null;
}

function AbonnementContent() {
  const { t } = useI18n();
  const searchParams = useSearchParams();
  const [subscription, setSubscription] = useState<Subscription | null>(
    () => pageCache.get<{ subscription: Subscription }>(CACHE_KEY)?.subscription ?? null
  );
  const [loadingSubscription, setLoadingSubscription] = useState(() => !pageCache.get(CACHE_KEY));
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);
  const [canceling, setCanceling] = useState(false);
  const [showConfirmCancel, setShowConfirmCancel] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Duo feature state
  const [vaults, setVaults] = useState<Vault[]>([]);
  const [duoEmail, setDuoEmail] = useState('');
  const [duoVaultId, setDuoVaultId] = useState('');
  const [duoLoading, setDuoLoading] = useState(false);
  const [duoSuccess, setDuoSuccess] = useState<string | null>(null);
  const [duoError, setDuoError] = useState<string | null>(null);

  const fetchSubscription = useCallback(async () => {
    try {
      const res = await fetch('/api/user/subscription');
      if (res.ok) {
        const data = await res.json();
        setSubscription(data.subscription);
        pageCache.set(CACHE_KEY, data);
      }
    } catch {}
    finally { setLoadingSubscription(false); }
  }, []);

  const fetchVaults = useCallback(async () => {
    try {
      const res = await fetch('/api/vaults');
      if (res.ok) {
        const data = await res.json();
        setVaults(data.vaults ?? []);
      }
    } catch {}
  }, []);

  useEffect(() => {
    const status = searchParams.get('status');
    const sessionId = searchParams.get('session_id');

    if (status === 'success' && sessionId) {
      setSuccessMsg('Paiement reçu ! Activation de votre abonnement...');
      fetch('/api/stripe/activate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId }),
      })
        .then(r => r.json())
        .then(data => {
          if (data.success) {
            setSuccessMsg('Abonnement activé ! Vous avez maintenant accès à toutes les fonctionnalités.');
            fetchSubscription();
          } else {
            setSuccessMsg('Paiement confirmé. Rechargez la page si votre abonnement ne s\'affiche pas.');
          }
        })
        .catch(() => {
          setSuccessMsg('Paiement confirmé. Rechargez la page si votre abonnement ne s\'affiche pas.');
        });
    } else if (status === 'cancel') {
      setError('Paiement annulé. Aucun montant n\'a été débité.');
    }

    fetchSubscription();
    fetchVaults();
  }, [searchParams, fetchSubscription, fetchVaults]);

  const handleDuoInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setDuoError(null);
    setDuoSuccess(null);
    if (!duoVaultId) { setDuoError('Sélectionnez un coffre.'); return; }
    if (!duoEmail.trim()) { setDuoError('Entrez un email.'); return; }
    setDuoLoading(true);
    try {
      const res = await fetch(`/api/vaults/${duoVaultId}/invite`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: duoEmail.trim() }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setDuoSuccess(`Invitation envoyée à ${duoEmail.trim()} !`);
        setDuoEmail('');
        setDuoVaultId('');
        fetchVaults();
      } else {
        setDuoError(data.error || 'Erreur lors de l\'envoi.');
      }
    } catch {
      setDuoError('Impossible de contacter le serveur.');
    } finally {
      setDuoLoading(false);
    }
  };

  const handleSubscribe = async (planId: string) => {
    setLoadingPlan(planId);
    setError(null);
    try {
      const res = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planId }),
      });

      let data: any = {};
      try {
        data = await res.json();
      } catch {
        setError(`Erreur serveur (${res.status}). Réessayez.`);
        setLoadingPlan(null);
        return;
      }

      if (!res.ok) {
        setError(`Erreur ${res.status} : ${data.error || 'Problème lors de la création du paiement.'}`);
        setLoadingPlan(null);
        return;
      }

      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
      } else {
        setError('URL de paiement manquante. Contactez le support.');
        setLoadingPlan(null);
      }
    } catch (err) {
      setError('Impossible de joindre le serveur. Vérifiez votre connexion.');
      setLoadingPlan(null);
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    setError(null);
    try {
      const res = await fetch('/api/stripe/sync', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        setSuccessMsg('Abonnement synchronisé.');
        fetchSubscription();
      } else {
        setError(data.error || 'Erreur lors de la synchronisation.');
      }
    } catch {
      setError('Impossible de contacter le serveur.');
    } finally {
      setSyncing(false);
    }
  };

  const handleCancel = async () => {
    setCanceling(true);
    setError(null);
    try {
      const res = await fetch('/api/stripe/cancel', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        setSuccessMsg('Abonnement annulé. Votre accès reste actif jusqu\'à la fin de la période.');
        setShowConfirmCancel(false);
        fetchSubscription();
      } else {
        setError(data.error || 'Erreur lors de l\'annulation.');
      }
    } catch {
      setError('Impossible de contacter le serveur.');
    } finally {
      setCanceling(false);
    }
  };

  const isActive = subscription?.status === 'active';
  const isCanceled = subscription?.status === 'canceled';
  const currentPlanId = subscription?.plan;

  const nextPayment = subscription?.currentPeriodEnd
    ? new Date(subscription.currentPeriodEnd).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
    : null;

  const memberSince = subscription?.createdAt
    ? new Date(subscription.createdAt).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
    : null;

  return (
    <div className="max-w-5xl space-y-8">
      {/* Messages */}
      {successMsg && (
        <div className="bg-emerald-50 dark:bg-emerald-950 border-2 border-emerald-400 rounded-xl p-4 text-emerald-800 dark:text-emerald-300 font-semibold flex items-start gap-3">
          <svg className="w-5 h-5 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
          </svg>
          {successMsg}
        </div>
      )}
      {error && (
        <div className="bg-red-50 dark:bg-red-950 border-2 border-red-400 rounded-xl p-4 text-red-700 dark:text-red-300 font-semibold flex items-start gap-3">
          <svg className="w-5 h-5 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          {error}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-4xl font-black text-gray-900 dark:text-white">{t('Mon Abonnement')}</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1 text-sm md:text-base">{t('Gérez votre plan Disciplo')}</p>
        </div>
        <Link href="/dashboard/parametres" className="px-4 md:px-5 py-2 md:py-2.5 bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-white font-bold rounded-xl hover:bg-gray-200 dark:hover:bg-gray-600 transition-all text-sm flex-shrink-0">
          ← Retour
        </Link>
      </div>

      {/* Statut actuel */}
      {loadingSubscription ? (
        <div className="flex justify-center py-10">
          <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : isActive ? (
        <div className="bg-gradient-to-br from-emerald-600 to-emerald-800 rounded-2xl p-7 text-white shadow-xl">
          <div className="flex items-start justify-between mb-5">
            <div>
              <p className="text-xs opacity-70 font-bold uppercase tracking-widest">{t('Abonnement actif')}</p>
              <p className="text-3xl font-black mt-1 capitalize">{currentPlanId ?? 'Disciplo'}</p>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={handleSync} disabled={syncing} className="bg-white/20 hover:bg-white/30 px-3 py-1.5 rounded-xl text-xs font-bold border border-white/30 transition-all disabled:opacity-50">
                {syncing ? '...' : 'Sync'}
              </button>
              <span className="bg-white/20 px-4 py-1.5 rounded-xl text-sm font-black border border-white/30">Actif</span>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="bg-white/10 rounded-xl p-4"><p className="text-xs opacity-70 font-bold uppercase">{t('Statut')}</p><p className="text-lg font-black mt-1">Actif</p></div>
            {nextPayment && <div className="bg-white/10 rounded-xl p-4"><p className="text-xs opacity-70 font-bold uppercase">{t('Prochain paiement')}</p><p className="text-lg font-black mt-1">{nextPayment}</p></div>}
            {memberSince && <div className="bg-white/10 rounded-xl p-4"><p className="text-xs opacity-70 font-bold uppercase">{t('Membre depuis')}</p><p className="text-lg font-black mt-1">{memberSince}</p></div>}
          </div>
        </div>
      ) : isCanceled ? (
        <div className="bg-orange-50 dark:bg-orange-950 border-2 border-orange-300 rounded-2xl p-7">
          <p className="text-xl font-black text-orange-800 dark:text-orange-300">Abonnement annulé</p>
          {nextPayment && <p className="text-orange-600 dark:text-orange-400 mt-1 text-sm">Accès maintenu jusqu'au {nextPayment}.</p>}
        </div>
      ) : (
        <div className="bg-gray-100 dark:bg-gray-800 rounded-2xl p-8 text-center border-2 border-dashed border-gray-300 dark:border-gray-600 space-y-4">
          <p className="text-xl font-black text-gray-700 dark:text-gray-300">Aucun abonnement actif</p>
          <p className="text-gray-500 dark:text-gray-400 text-sm">Choisissez un plan ci-dessous pour déverrouiller toutes les fonctionnalités.</p>
          <button onClick={handleSync} disabled={syncing} className="mx-auto px-5 py-2 bg-emerald-600 text-white font-bold rounded-xl text-sm hover:bg-emerald-700 disabled:opacity-50 transition-all flex items-center gap-2">
            {syncing ? <><span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Synchronisation...</> : 'Synchroniser mon abonnement'}
          </button>
        </div>
      )}

      {/* Duo Feature — visible Premium & Annuel */}
      {isActive && (currentPlanId === 'premium' || currentPlanId === 'annuel') && (
        <div className="bg-white dark:bg-gray-800 border-2 border-purple-300 dark:border-purple-700 rounded-2xl p-7 space-y-5">
          <div className="flex items-center gap-3">
            <div>
              <h2 className="text-xl font-black text-gray-900 dark:text-white">{t('Coffres Duo')}</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">Invitez un partenaire à rejoindre l'un de vos coffres</p>
            </div>
          </div>

          {duoSuccess && (
            <div className="bg-purple-50 dark:bg-purple-950 border border-purple-300 rounded-xl p-3 text-purple-800 dark:text-purple-300 text-sm font-semibold flex items-center gap-2">
              <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              {duoSuccess}
            </div>
          )}
          {duoError && (
            <div className="bg-red-50 dark:bg-red-950 border border-red-300 rounded-xl p-3 text-red-700 dark:text-red-300 text-sm font-semibold flex items-center gap-2">
              <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              {duoError}
            </div>
          )}

          <form onSubmit={handleDuoInvite} className="space-y-4">
            {/* Barre de recherche email */}
            <div>
              <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wide mb-1.5">
                Email du partenaire
              </label>
              <div className="relative">
                <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <input
                  type="email"
                  value={duoEmail}
                  onChange={e => setDuoEmail(e.target.value)}
                  placeholder="exemple@email.com"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border-2 border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:border-purple-400 dark:focus:border-purple-500 transition text-sm"
                />
              </div>
            </div>

            {/* Sélection du coffre */}
            <div>
              <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wide mb-1.5">
                Coffre à partager
              </label>
              {vaults.length === 0 ? (
                <p className="text-sm text-gray-400 italic">Aucun coffre disponible. <a href="/dashboard/coffres" className="text-purple-500 underline">Créez un coffre</a> d'abord.</p>
              ) : (
                <select
                  value={duoVaultId}
                  onChange={e => setDuoVaultId(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:border-purple-400 dark:focus:border-purple-500 transition text-sm"
                >
                  <option value="">— Sélectionner un coffre —</option>
                  {vaults.filter(v => !v.partner).map(v => (
                    <option key={v.id} value={v.id}>{v.name}</option>
                  ))}
                </select>
              )}
            </div>

            <button
              type="submit"
              disabled={duoLoading || vaults.length === 0}
              className="w-full py-3 bg-gradient-to-r from-purple-500 to-purple-700 text-white font-black rounded-xl text-sm uppercase tracking-wide hover:opacity-90 hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
            >
              {duoLoading ? (
                <><span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Envoi...</>
              ) : (
                <>Inviter au Duo</>
              )}
            </button>
          </form>
        </div>
      )}

      {/* Plans */}
      <div>
        <h2 className="text-2xl font-black text-gray-900 dark:text-white mb-5">
          {isActive ? t('Changer de plan') : t('Choisir un plan')}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {plans.map((plan) => {
            const isCurrent = currentPlanId === plan.id && isActive;
            const isLoading = loadingPlan === plan.id;
            const anyLoading = loadingPlan !== null;

            return (
              <div
                key={plan.id}
                className={`relative rounded-2xl border-2 p-6 flex flex-col bg-white dark:bg-gray-800 transition-all ${
                  plan.highlight ? 'border-amber-400 shadow-lg' : 'border-gray-200 dark:border-gray-700'
                } ${isCurrent ? 'ring-2 ring-emerald-500' : ''}`}
              >
                {'badge' in plan && plan.badge && (
                  <span className={`absolute -top-3 right-4 px-3 py-1 text-xs font-black rounded-full text-white bg-gradient-to-r ${plan.color}`}>
                    {plan.badge}
                  </span>
                )}
                {isCurrent && (
                  <span className="absolute -top-3 left-4 px-3 py-1 text-xs font-black rounded-full bg-emerald-500 text-white">
                    {t('Plan actuel')}
                  </span>
                )}

                <div className="mb-4">
                  <span className={`inline-block px-3 py-1 rounded-lg text-white font-black text-sm bg-gradient-to-r ${plan.color}`}>
                    {plan.name}
                  </span>
                  <p className="text-gray-400 text-xs mt-2">{t(plan.description)}</p>
                  <p className="text-3xl font-black text-gray-900 dark:text-white mt-2">
                    {plan.price}<span className="text-sm font-normal text-gray-400">{plan.period}</span>
                  </p>
                </div>

                <ul className="space-y-2 mb-5 flex-1">
                  {plan.features.map((f, i) => (
                    <li key={i} className="flex items-start gap-2 text-gray-700 dark:text-gray-300 text-sm">
                      <svg className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                      {t(f)}
                    </li>
                  ))}
                </ul>

                {isCurrent ? (
                  <div className="w-full py-3 text-center bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 font-black rounded-xl text-sm">
                    {t('Plan actuel')}
                  </div>
                ) : (
                  <button
                    onClick={() => handleSubscribe(plan.id)}
                    disabled={anyLoading}
                    className={`w-full py-3 font-black rounded-xl text-sm uppercase tracking-wide transition-all text-white bg-gradient-to-r ${plan.color} hover:opacity-90 hover:shadow-lg disabled:opacity-60 disabled:cursor-not-allowed`}
                  >
                    {isLoading ? (
                      <span className="flex items-center justify-center gap-2">
                        <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        {t('Ouverture du paiement...')}
                      </span>
                    ) : (
                      isActive ? `${t('Passer à')} ${plan.name}` : `${t("S'abonner —")} ${plan.price}`
                    )}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Sécurité paiement */}

      {/* Annuler */}
      {isActive && !showConfirmCancel && (
        <div className="text-center">
          <button onClick={() => setShowConfirmCancel(true)} className="text-sm text-gray-400 hover:text-red-500 transition-colors underline">
            {t('Annuler mon abonnement')}
          </button>
        </div>
      )}
      {showConfirmCancel && (
        <div className="bg-red-50 dark:bg-red-950 border-2 border-red-200 dark:border-red-800 rounded-2xl p-7 text-center space-y-4">
          <p className="text-lg font-black text-red-800 dark:text-red-300">{t("Confirmer l'annulation ?")}</p>
          <p className="text-red-600 dark:text-red-400 text-sm">
            {nextPayment ? `Accès maintenu jusqu'au ${nextPayment}. Aucun remboursement.` : 'Annulé à la fin de la période en cours.'}
          </p>
          <div className="flex gap-3 w-full max-w-xs mx-auto">
            <button onClick={() => setShowConfirmCancel(false)} className="flex-1 py-2.5 bg-gray-200 dark:bg-gray-700 font-bold rounded-xl text-sm">{t('Non, garder')}</button>
            <button onClick={handleCancel} disabled={canceling} className="flex-1 py-2.5 bg-red-600 text-white font-black rounded-xl text-sm hover:bg-red-700 disabled:opacity-50">
              {canceling ? 'Annulation...' : t('Oui, annuler')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AbonnementPage() {
  return (
    <Suspense fallback={
      <div className="flex justify-center py-20">
        <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
      </div>
    }>
      <AbonnementContent />
    </Suspense>
  );
}
