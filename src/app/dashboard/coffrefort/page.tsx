'use client';

import { useState, useEffect, useCallback } from 'react';
import { pageCache } from '@/lib/page-cache';
const CACHE_KEY = '/api/coffrefort';
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { getStripe } from '@/lib/stripe-client';
import { useI18n } from '@/providers/I18nProvider';

interface CoffreFortTransaction {
  id: string;
  type: 'deposit' | 'withdraw';
  amountInCents: number;
  note: string | null;
  createdAt: string;
}

interface CoffreFort {
  id: string;
  name: string;
  balanceInCents: number;
  createdAt: string;
  transactions: CoffreFortTransaction[];
}

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const d = Math.floor(diff / 86400000);
  if (d === 0) return "Aujourd'hui";
  if (d === 1) return 'Hier';
  if (d < 30) return `Il y a ${d}j`;
  const m = Math.floor(d / 30);
  if (m < 12) return `Il y a ${m} mois`;
  return `Il y a ${Math.floor(m / 12)} an${Math.floor(m / 12) > 1 ? 's' : ''}`;
}

// Couleurs de fond par index (pour varier les cartes)
const CARD_GRADIENTS = [
  'from-slate-800 to-slate-900',
  'from-gray-800 to-zinc-900',
  'from-neutral-800 to-stone-900',
  'from-zinc-800 to-gray-900',
];

// ─── Modal de création ────────────────────────────────────────────────────────

function CreateModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const { t } = useI18n();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [codeConfirm, setCodeConfirm] = useState('');
  const [showCode, setShowCode] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (code !== codeConfirm) { setError('Les codes ne correspondent pas'); return; }
    if (code.length < 4) { setError('Le code doit faire au moins 4 caractères'); return; }
    setLoading(true);
    try {
      const res = await fetch('/api/coffrefort', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, unlockCode: code }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || 'Erreur'); return; }
      onCreated();
      onClose();
    } catch { setError('Erreur réseau'); }
    finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={onClose}>
      <div
        className="bg-white dark:bg-gray-900 w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Handle bar mobile */}
        <div className="flex justify-center pt-3 pb-1 sm:hidden">
          <div className="w-10 h-1 bg-gray-300 dark:bg-gray-600 rounded-full" />
        </div>

        {/* Header avec icône */}
        <div className="px-6 pt-4 pb-6 sm:pt-6">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#10B981] to-[#059669] flex items-center justify-center shadow-lg flex-shrink-0">
              <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
            <div>
              <h2 className="text-xl font-black text-gray-900 dark:text-white">{t('Nouveau Coffre Fort')}</h2>
              <p className="text-xs text-gray-500 mt-0.5">Votre épargne sécurisée par code secret</p>
            </div>
          </div>

          {error && (
            <div className="mb-5 flex items-center gap-2.5 px-4 py-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 rounded-xl">
              <svg className="w-4 h-4 text-red-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
              <p className="text-sm text-red-600 dark:text-red-400 font-semibold">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Nom */}
            <div>
              <label className="block text-[11px] font-black uppercase tracking-widest text-gray-400 mb-2">{t('Nom du coffre')}</label>
              <input
                type="text" value={name} onChange={e => setName(e.target.value)} required
                placeholder="Ex : Vacances 2025, Urgences…"
                className="w-full px-4 py-3.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white text-sm font-semibold placeholder:font-normal placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#10B981] focus:border-transparent transition"
              />
            </div>

            {/* Code */}
            <div>
              <label className="block text-[11px] font-black uppercase tracking-widest text-gray-400 mb-2">{t('Code secret')}</label>
              <div className="relative">
                <input
                  type={showCode ? 'text' : 'password'} value={code} onChange={e => setCode(e.target.value)} required
                  placeholder="Min. 4 caractères"
                  className="w-full px-4 py-3.5 pr-12 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white text-sm font-semibold placeholder:font-normal placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#10B981] focus:border-transparent transition"
                />
                <button type="button" onClick={() => setShowCode(v => !v)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition">
                  <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    {showCode
                      ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                      : <><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></>
                    }
                  </svg>
                </button>
              </div>
            </div>

            {/* Confirmer code */}
            <div>
              <label className="block text-[11px] font-black uppercase tracking-widest text-gray-400 mb-2">{t('Confirmer le code')}</label>
              <div className="relative">
                <input
                  type={showConfirm ? 'text' : 'password'} value={codeConfirm} onChange={e => setCodeConfirm(e.target.value)} required
                  placeholder="Répéter le code"
                  className={`w-full px-4 py-3.5 pr-12 rounded-xl border bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white text-sm font-semibold placeholder:font-normal placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#10B981] focus:border-transparent transition ${
                    codeConfirm && code !== codeConfirm
                      ? 'border-red-300 dark:border-red-700'
                      : 'border-gray-200 dark:border-gray-700'
                  }`}
                />
                <button type="button" onClick={() => setShowConfirm(v => !v)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition">
                  <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    {showConfirm
                      ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                      : <><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></>
                    }
                  </svg>
                </button>
              </div>
              {codeConfirm && code !== codeConfirm && (
                <p className="text-xs text-red-500 mt-1.5 font-semibold">Les codes ne correspondent pas</p>
              )}
            </div>

            <div className="pt-1 flex gap-3">
              <button type="button" onClick={onClose} className="flex-1 py-3.5 border-2 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 font-black rounded-xl text-sm hover:bg-gray-50 dark:hover:bg-gray-800 transition">
                {t('Annuler')}
              </button>
              <button
                type="submit" disabled={loading || (!!codeConfirm && code !== codeConfirm)}
                className="flex-1 py-3.5 bg-gradient-to-r from-[#10B981] to-[#059669] text-white font-black rounded-xl text-sm disabled:opacity-50 hover:shadow-lg hover:shadow-emerald-500/20 transition-all"
              >
                {loading ? t('Création...') : t('Créer')}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

// ─── Modal dépôt (Stripe) ────────────────────────────────────────────────────

function DepositModalInner({
  cf, onClose, onDone,
}: {
  cf: CoffreFort;
  onClose: () => void;
  onDone: () => void;
}) {
  const { formatCurrency: fmt } = useI18n();
  const stripe = useStripe();
  const elements = useElements();
  const [amount, setAmount] = useState('');
  const [saveCard, setSaveCard] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;
    setError('');
    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum < 0.5) { setError('Montant minimum : 0,50€'); return; }
    setLoading(true);
    try {
      // 1. Créer le PaymentIntent côté serveur
      const res = await fetch(`/api/coffrefort/${cf.id}/deposit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: amountNum }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || 'Erreur'); return; }

      // 2. Confirmer le paiement côté client
      const cardElement = elements.getElement(CardElement);
      if (!cardElement) { setError('Carte non chargée'); return; }

      const { error: stripeError, paymentIntent } = await stripe.confirmCardPayment(
        data.clientSecret,
        { payment_method: { card: cardElement } }
      );
      if (stripeError) { setError(stripeError.message || 'Paiement refusé'); return; }
      if (paymentIntent?.status !== 'succeeded') { setError('Paiement non validé'); return; }

      // 3. Confirmer côté serveur (crédite le coffre)
      const confirmRes = await fetch(`/api/coffrefort/${cf.id}/deposit/confirm`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paymentIntentId: paymentIntent.id, saveCard }),
      });
      const confirmData = await confirmRes.json();
      if (!confirmRes.ok) { setError(confirmData.error || 'Erreur confirmation'); return; }

      onDone();
      onClose();
    } catch { setError('Erreur réseau'); }
    finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={onClose}>
      <div
        className="bg-white dark:bg-gray-900 w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex justify-center pt-3 pb-1 sm:hidden">
          <div className="w-10 h-1 bg-gray-300 dark:bg-gray-600 rounded-full" />
        </div>

        <div className="px-6 py-5 bg-gradient-to-r from-emerald-500 to-emerald-600">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/80 text-xs font-bold uppercase tracking-widest">Déposer dans</p>
              <h2 className="text-white font-black text-lg mt-0.5">{cf.name}</h2>
            </div>
            <div className="text-right">
              <p className="text-white/70 text-xs font-semibold">Solde actuel</p>
              <p className="text-white font-black text-xl">{fmt(cf.balanceInCents)}</p>
            </div>
          </div>
        </div>

        <div className="px-6 py-5">
          {error && (
            <div className="mb-4 flex items-center gap-2.5 px-3.5 py-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 rounded-xl">
              <svg className="w-4 h-4 text-red-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
              <p className="text-sm text-red-600 dark:text-red-400 font-semibold">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Montant */}
            <div>
              <label className="block text-[11px] font-black uppercase tracking-widest text-gray-400 mb-2">Montant</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-black text-lg">€</span>
                <input
                  type="number" step="0.01" min="0.50" value={amount}
                  onChange={e => setAmount(e.target.value)} required
                  placeholder="0,00"
                  className="w-full pl-9 pr-4 py-3.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white text-lg font-black placeholder:font-normal placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition"
                />
              </div>
              <div className="flex gap-1.5 mt-2">
                {[10, 20, 50, 100].map(v => (
                  <button key={v} type="button" onClick={() => setAmount(String(v))}
                    className="px-2.5 py-1 bg-gray-100 dark:bg-gray-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 hover:text-emerald-700 dark:hover:text-emerald-400 text-gray-600 dark:text-gray-400 text-xs font-bold rounded-lg transition border border-transparent hover:border-emerald-200 dark:hover:border-emerald-800">
                    +{v}€
                  </button>
                ))}
              </div>
            </div>

            {/* Carte bancaire */}
            <div>
              <label className="block text-[11px] font-black uppercase tracking-widest text-gray-400 mb-2">Carte bancaire</label>
              <div className="px-4 py-3.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
                <CardElement options={{
                  style: {
                    base: {
                      fontSize: '14px',
                      color: '#111827',
                      fontFamily: 'ui-sans-serif, system-ui, sans-serif',
                      '::placeholder': { color: '#9CA3AF' },
                    },
                    invalid: { color: '#EF4444' },
                  },
                  hidePostalCode: true,
                }} />
              </div>
            </div>

            {/* Sauvegarder la carte */}
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" checked={saveCard} onChange={e => setSaveCard(e.target.checked)}
                className="w-4 h-4 rounded text-emerald-500 accent-emerald-500" />
              <span className="text-xs text-gray-600 dark:text-gray-400 font-semibold">Sauvegarder cette carte</span>
            </label>

            <div className="pt-1 flex gap-3">
              <button type="button" onClick={onClose}
                className="flex-1 py-3.5 border-2 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 font-black rounded-xl text-sm hover:bg-gray-50 dark:hover:bg-gray-800 transition">
                Annuler
              </button>
              <button type="submit" disabled={loading || !stripe}
                className="flex-1 py-3.5 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-black rounded-xl text-sm disabled:opacity-50 transition-all hover:shadow-lg hover:shadow-emerald-500/25">
                {loading ? 'Traitement...' : 'Déposer'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

function DepositModal({ cf, onClose, onDone }: { cf: CoffreFort; onClose: () => void; onDone: () => void }) {
  return (
    <Elements stripe={getStripe()}>
      <DepositModalInner cf={cf} onClose={onClose} onDone={onDone} />
    </Elements>
  );
}

// ─── Modal retrait ────────────────────────────────────────────────────────────

function WithdrawModal({ cf, onClose, onDone }: { cf: CoffreFort; onClose: () => void; onDone: () => void }) {
  const { formatCurrency: fmt } = useI18n();
  const [amount, setAmount] = useState('');
  const [code, setCode] = useState('');
  const [showCode, setShowCode] = useState(false);
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const quickAmounts = [
    Math.round(cf.balanceInCents * 0.25) / 100,
    Math.round(cf.balanceInCents * 0.5) / 100,
    Math.round(cf.balanceInCents * 0.75) / 100,
    cf.balanceInCents / 100,
  ].filter(v => v > 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum <= 0) { setError('Montant invalide'); return; }
    if (amountNum * 100 > cf.balanceInCents) { setError('Solde insuffisant'); return; }
    setLoading(true);
    try {
      const res = await fetch(`/api/coffrefort/${cf.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'withdraw', amount: amountNum, unlockCode: code, note }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || 'Erreur'); return; }
      onDone();
      onClose();
    } catch { setError('Erreur réseau'); }
    finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={onClose}>
      <div className="bg-white dark:bg-gray-900 w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
        <div className="flex justify-center pt-3 pb-1 sm:hidden">
          <div className="w-10 h-1 bg-gray-300 dark:bg-gray-600 rounded-full" />
        </div>

        <div className="px-6 py-5 bg-gradient-to-r from-red-500 to-rose-600">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/80 text-xs font-bold uppercase tracking-widest">Retirer de</p>
              <h2 className="text-white font-black text-lg mt-0.5">{cf.name}</h2>
            </div>
            <div className="text-right">
              <p className="text-white/70 text-xs font-semibold">Solde actuel</p>
              <p className="text-white font-black text-xl">{fmt(cf.balanceInCents)}</p>
            </div>
          </div>
        </div>

        <div className="px-6 py-5">
          {error && (
            <div className="mb-4 flex items-center gap-2.5 px-3.5 py-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 rounded-xl">
              <svg className="w-4 h-4 text-red-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
              <p className="text-sm text-red-600 dark:text-red-400 font-semibold">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-[11px] font-black uppercase tracking-widest text-gray-400 mb-2">Montant</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-black text-lg">€</span>
                <input type="number" step="0.01" min="0.01" value={amount} onChange={e => setAmount(e.target.value)} required
                  placeholder="0,00"
                  className="w-full pl-9 pr-4 py-3.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white text-lg font-black placeholder:font-normal placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-red-400 focus:border-transparent transition"
                />
              </div>
              {quickAmounts.length > 0 && (
                <div className="flex gap-1.5 mt-2 flex-wrap">
                  {quickAmounts.map(v => (
                    <button key={v} type="button" onClick={() => setAmount(String(v))}
                      className="px-2.5 py-1 bg-gray-100 dark:bg-gray-800 hover:bg-red-50 dark:hover:bg-red-950/30 hover:text-red-700 dark:hover:text-red-400 text-gray-600 dark:text-gray-400 text-xs font-bold rounded-lg transition border border-transparent hover:border-red-200 dark:hover:border-red-800">
                      {v}€
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="block text-[11px] font-black uppercase tracking-widest text-gray-400 mb-2">Code secret</label>
              <div className="relative">
                <input type={showCode ? 'text' : 'password'} value={code} onChange={e => setCode(e.target.value)} required
                  placeholder="Votre code de déverrouillage"
                  className="w-full px-4 py-3.5 pr-12 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white text-sm font-semibold placeholder:font-normal placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-red-400 focus:border-transparent transition"
                />
                <button type="button" onClick={() => setShowCode(v => !v)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    {showCode
                      ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                      : <><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></>
                    }
                  </svg>
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-black uppercase tracking-widest text-gray-400 mb-2">Note <span className="font-normal normal-case tracking-normal">(optionnel)</span></label>
              <input type="text" value={note} onChange={e => setNote(e.target.value)} placeholder="Raison du retrait..."
                className="w-full px-4 py-3.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white text-sm font-semibold placeholder:font-normal placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-red-400 focus:border-transparent transition"
              />
            </div>

            <div className="pt-1 flex gap-3">
              <button type="button" onClick={onClose}
                className="flex-1 py-3.5 border-2 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 font-black rounded-xl text-sm hover:bg-gray-50 dark:hover:bg-gray-800 transition">
                Annuler
              </button>
              <button type="submit" disabled={loading}
                className="flex-1 py-3.5 bg-gradient-to-r from-red-500 to-rose-600 text-white font-black rounded-xl text-sm disabled:opacity-50 transition-all hover:shadow-lg hover:shadow-red-500/25">
                {loading ? 'Traitement...' : 'Retirer'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

// ─── Carte coffre fort (style carte bancaire) ─────────────────────────────────

function CoffreFortCard({ cf, index, onRefresh }: { cf: CoffreFort; index: number; onRefresh: () => void }) {
  const { t, formatCurrency: fmt } = useI18n();
  const [expanded, setExpanded] = useState(false);
  const [modal, setModal] = useState<'deposit' | 'withdraw' | null>(null);

  const gradient = CARD_GRADIENTS[index % CARD_GRADIENTS.length];
  const totalDeposited = cf.transactions.filter(t => t.type === 'deposit').reduce((s, t) => s + t.amountInCents, 0);
  const totalWithdrawn = cf.transactions.filter(t => t.type === 'withdraw').reduce((s, t) => s + t.amountInCents, 0);
  const progressPct = totalDeposited > 0 ? Math.min(100, (cf.balanceInCents / totalDeposited) * 100) : 0;

  return (
    <>
      <div className="rounded-2xl overflow-hidden shadow-lg border border-gray-200/60 dark:border-gray-700/60">

        {/* Carte principale — style premium sombre */}
        <div className={`bg-gradient-to-br ${gradient} p-6 relative overflow-hidden`}>
          {/* Motif décoratif */}
          <div className="absolute -top-8 -right-8 w-40 h-40 rounded-full border border-white/5" />
          <div className="absolute -top-4 -right-4 w-28 h-28 rounded-full border border-white/5" />
          <div className="absolute top-1/2 -left-10 w-32 h-32 rounded-full border border-white/5" />

          {/* Haut de carte : nom + cadenas */}
          <div className="flex items-start justify-between relative z-10 mb-8">
            <div>
              <p className="text-white/50 text-[10px] font-bold uppercase tracking-widest">Coffre Fort</p>
              <h3 className="text-white font-black text-xl mt-0.5 leading-tight">{cf.name}</h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-white/10 backdrop-blur flex items-center justify-center">
              <svg className="w-5 h-5 text-white/80" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
          </div>

          {/* Solde */}
          <div className="relative z-10 mb-5">
            <p className="text-white/50 text-xs font-semibold mb-1">Solde actuel</p>
            <p className="text-white font-black text-4xl tracking-tight">{fmt(cf.balanceInCents)}</p>
          </div>

          {/* Stats bas de carte */}
          <div className="flex items-end justify-between relative z-10">
            <div className="flex gap-5">
              <div>
                <p className="text-white/40 text-[10px] font-bold uppercase tracking-wider">Déposé</p>
                <p className="text-white/90 font-bold text-sm">{fmt(totalDeposited)}</p>
              </div>
              {totalWithdrawn > 0 && (
                <div>
                  <p className="text-white/40 text-[10px] font-bold uppercase tracking-wider">Retiré</p>
                  <p className="text-white/90 font-bold text-sm">{fmt(totalWithdrawn)}</p>
                </div>
              )}
            </div>
            <p className="text-white/40 text-[10px] font-semibold">{timeAgo(cf.createdAt)}</p>
          </div>
        </div>

        {/* Barre de progression */}
        {totalDeposited > 0 && (
          <div className="h-1 bg-gray-200 dark:bg-gray-700">
            <div
              className="h-full bg-gradient-to-r from-[#10B981] to-[#FCD34D] transition-all duration-700"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        )}

        {/* Actions */}
        <div className="bg-white dark:bg-gray-800 px-5 py-4 flex gap-2.5">
          <button
            onClick={() => setModal('deposit')}
            className="flex-1 flex items-center justify-center gap-2 py-3 bg-gradient-to-r from-[#10B981] to-[#059669] text-white font-black text-sm rounded-xl hover:shadow-lg hover:shadow-emerald-500/20 transition-all active:scale-95"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M7 11l5-5m0 0l5 5m-5-5v12" />
            </svg>
            {t('Déposer')}
          </button>
          <button
            onClick={() => setModal('withdraw')}
            disabled={cf.balanceInCents === 0}
            className="flex-1 flex items-center justify-center gap-2 py-3 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 font-black text-sm rounded-xl hover:bg-gray-200 dark:hover:bg-gray-600 transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 13l-5 5m0 0l-5-5m5 5V6" />
            </svg>
            {t('Retirer')}
          </button>
          <button
            onClick={() => setExpanded(e => !e)}
            className={`p-3 rounded-xl transition-all active:scale-95 ${
              expanded
                ? 'bg-gray-900 dark:bg-white text-white dark:text-gray-900'
                : 'bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600'
            }`}
            aria-label={t('Historique')}
          >
            <svg className={`w-4 h-4 transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
        </div>

        {/* Historique dépliant */}
        {expanded && (
          <div className="bg-gray-50 dark:bg-gray-800/50 border-t border-gray-100 dark:border-gray-700">
            <div className="px-5 py-3 border-b border-gray-100 dark:border-gray-700/50">
              <p className="text-[11px] font-black uppercase tracking-widest text-gray-400">Historique</p>
            </div>
            {cf.transactions.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-sm text-gray-400 font-semibold">{t('Aucun mouvement')}</p>
                <p className="text-xs text-gray-400 mt-1">{t('Faites votre premier dépôt')}</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100 dark:divide-gray-700/50">
                {cf.transactions.slice(0, 10).map(tx => (
                  <div key={tx.id} className="flex items-center justify-between px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 ${
                        tx.type === 'deposit'
                          ? 'bg-emerald-100 dark:bg-emerald-900/30'
                          : 'bg-red-100 dark:bg-red-900/30'
                      }`}>
                        <svg className={`w-3.5 h-3.5 ${tx.type === 'deposit' ? 'text-emerald-600' : 'text-red-500'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          {tx.type === 'deposit'
                            ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M7 11l5-5m0 0l5 5m-5-5v12" />
                            : <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 13l-5 5m0 0l-5-5m5 5V6" />
                          }
                        </svg>
                      </div>
                      <div>
                        <p className="text-xs font-bold text-gray-900 dark:text-white">
                          {tx.type === 'deposit' ? t('Dépôt') : t('Retrait')}
                        </p>
                        <p className="text-[10px] text-gray-400">{tx.note || timeAgo(tx.createdAt)}</p>
                      </div>
                    </div>
                    <span className={`font-black text-sm tabular-nums ${tx.type === 'deposit' ? 'text-emerald-600' : 'text-red-500'}`}>
                      {tx.type === 'deposit' ? '+' : '-'}{fmt(tx.amountInCents)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {modal === 'deposit' && (
        <DepositModal cf={cf} onClose={() => setModal(null)} onDone={onRefresh} />
      )}
      {modal === 'withdraw' && (
        <WithdrawModal cf={cf} onClose={() => setModal(null)} onDone={onRefresh} />
      )}
    </>
  );
}

// ─── Page principale ──────────────────────────────────────────────────────────

export default function CoffreFortPage() {
  const { t, formatCurrency: fmt } = useI18n();
  const [coffreForts, setCoffreForts] = useState<CoffreFort[]>(
    () => (pageCache.get<{ coffreForts: CoffreFort[] }>(CACHE_KEY)?.coffreForts ?? [])
  );
  const [loading, setLoading] = useState(() => !pageCache.get(CACHE_KEY));
  const [showCreate, setShowCreate] = useState(false);

  const fetchAll = useCallback(async () => {
    try {
      const res = await fetch('/api/coffrefort');
      if (res.ok) {
        const data = await res.json();
        setCoffreForts(data.coffreForts || []);
        pageCache.set(CACHE_KEY, data);
      }
    } catch {}
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const totalBalance = coffreForts.reduce((s, cf) => s + cf.balanceInCents, 0);

  if (loading) {
    return (
      <div className="flex justify-center items-center py-24">
        <div className="w-8 h-8 border-[3px] border-[#10B981] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-gray-900 dark:text-white">{t('Coffre Fort')}</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Votre épargne sécurisée par code secret</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-gray-900 dark:bg-white text-white dark:text-gray-900 font-black text-sm rounded-xl hover:opacity-80 transition-all shadow-sm active:scale-95"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
          </svg>
          {t('Nouveau')}
        </button>
      </div>

      {/* Banner total */}
      {coffreForts.length > 0 && (
        <div className="relative bg-gradient-to-br from-slate-900 to-gray-900 dark:from-gray-800 dark:to-gray-900 rounded-2xl p-6 overflow-hidden shadow-xl border border-gray-700/50">
          {/* Cercles décoratifs */}
          <div className="absolute -top-10 -right-10 w-48 h-48 rounded-full border border-white/5" />
          <div className="absolute -bottom-6 -left-6 w-32 h-32 rounded-full border border-white/5" />

          <div className="relative z-10 flex items-center justify-between">
            <div>
              <p className="text-white/50 text-xs font-bold uppercase tracking-widest">{t('Épargne totale')}</p>
              <p className="text-white font-black text-4xl mt-1 tracking-tight">{fmt(totalBalance)}</p>
              <p className="text-white/40 text-xs mt-2">
                Réparti dans {coffreForts.length} coffre{coffreForts.length > 1 ? 's' : ''} fort{coffreForts.length > 1 ? 's' : ''}
              </p>
            </div>
            <div className="w-16 h-16 rounded-2xl bg-white/10 backdrop-blur flex items-center justify-center">
              <svg className="w-8 h-8 text-[#10B981]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
          </div>
        </div>
      )}

      {/* Liste des coffres */}
      {coffreForts.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center px-4">
          <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-slate-800 to-gray-900 flex items-center justify-center mb-6 shadow-2xl">
            <svg className="w-12 h-12 text-white/40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <h3 className="text-xl font-black text-gray-800 dark:text-white">{t('Aucun coffre fort')}</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-2 mb-8 max-w-xs">
            Créez votre premier coffre fort et commencez à mettre de l'argent de côté en toute sécurité.
          </p>
          <button
            onClick={() => setShowCreate(true)}
            className="flex items-center gap-2 px-6 py-3.5 bg-gray-900 dark:bg-white text-white dark:text-gray-900 font-black text-sm rounded-xl hover:opacity-80 transition-all shadow-lg active:scale-95"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
            </svg>
            {t('Créer mon premier coffre fort')}
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {coffreForts.map((cf, i) => (
            <CoffreFortCard key={cf.id} cf={cf} index={i} onRefresh={fetchAll} />
          ))}
        </div>
      )}

      {showCreate && (
        <CreateModal onClose={() => setShowCreate(false)} onCreated={fetchAll} />
      )}
    </div>
  );
}
