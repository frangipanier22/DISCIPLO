'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { pageCache } from '@/lib/page-cache';
const CACHE_KEY = '/api/vaults';
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { getStripe } from '@/lib/stripe-client';

interface SavedCard {
  id: string;
  stripePaymentMethodId: string;
  brand: string;
  last4: string;
  expMonth: number;
  expYear: number;
}

interface PartnerInfo { id: string; name: string | null; email: string; subscription?: { status: string; plan: string } | null; }

interface Vault {
  id: string; name: string; description: string | null;
  balanceInCents: number; goalAmount: number; lockType: string;
  lockUntilDate: string | null; isActive: boolean;
  partner?: PartnerInfo | null;
  user?: PartnerInfo | null; // pour les coffres où on est partenaire
  invitations?: { invitedEmail: string }[];
  penaltyAmount?: number | null;
}

interface Invitation {
  id: string; token: string; vaultId: string; invitedEmail: string; createdAt: string;
  vault: { id: string; name: string; goalAmount: number; balanceInCents: number; user: { name: string | null; email: string } };
}

interface WithdrawRequest {
  id: string; vaultId: string; amountInCents: number; isBreakingRules: boolean;
  status: string; createdAt: string; expiresAt: string;
  requester: { id: string; name: string | null; email: string };
}

const fmt = (cents: number) => (cents / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });

function VaultCard({
  vault, isShared, isOwner, isPremium, selfBlocked, partnerBlocked, onDeposit, onWithdraw, onInvite, onLeave, onPenaltySettings, pendingRequests,
}: {
  vault: Vault; isShared: boolean; isOwner: boolean; isPremium: boolean;
  selfBlocked?: boolean; partnerBlocked?: boolean;
  onDeposit: (v: Vault) => void; onWithdraw: (v: Vault) => void;
  onInvite?: (v: Vault) => void; onLeave?: (v: Vault) => void;
  onPenaltySettings?: (v: Vault) => void; pendingRequests?: number;
}) {
  const pct = vault.goalAmount > 0 ? Math.min(100, Math.round((vault.balanceInCents / vault.goalAmount) * 100)) : 0;
  const done = vault.balanceInCents >= vault.goalAmount && vault.goalAmount > 0;
  const partner = isOwner ? vault.partner : vault.user;
  const pendingInvite = vault.invitations?.[0];
  const isDuo = isShared || !!vault.partner || !!pendingInvite;

  const accentBorder = isDuo
    ? 'border border-purple-100 dark:border-purple-900/40 border-l-[3px] border-l-purple-400 dark:border-l-purple-500'
    : 'border border-yellow-100 dark:border-yellow-900/30 border-l-[3px] border-l-yellow-400 dark:border-l-yellow-500';

  const accentBg = isDuo
    ? 'bg-white dark:bg-gray-800 hover:bg-purple-50/30 dark:hover:bg-purple-950/20'
    : 'bg-white dark:bg-gray-800 hover:bg-yellow-50/40 dark:hover:bg-yellow-950/10';

  return (
    <div className={`${accentBorder} ${accentBg} rounded-2xl p-4 md:p-5 transition-all duration-200 hover:shadow-md relative overflow-hidden group`}>

      {/* Bande couleur subtile en haut */}
      <div className={`absolute top-0 left-0 right-0 h-0.5 ${isDuo ? 'bg-gradient-to-r from-purple-300/60 via-purple-400/40 to-transparent dark:from-purple-600/40' : 'bg-gradient-to-r from-yellow-300/60 via-yellow-400/40 to-transparent dark:from-yellow-500/40'}`} />

      {/* Badge notifications retrait en attente */}
      {isDuo && pendingRequests !== undefined && pendingRequests > 0 && (
        <div className="absolute top-2 right-2 z-10 w-5 h-5 bg-red-500 text-white text-[10px] font-black rounded-full flex items-center justify-center shadow-md">
          {pendingRequests > 9 ? '9+' : pendingRequests}
        </div>
      )}

      {/* Gear icon pour réglages pénalité (Premium/Annuel owner) */}
      {isPremium && isOwner && onPenaltySettings && (
        <button
          onClick={() => onPenaltySettings(vault)}
          className="absolute top-3 left-3 z-10 w-7 h-7 rounded-lg bg-white/70 dark:bg-gray-700/60 border border-gray-200/60 dark:border-gray-600/40 text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-white dark:hover:bg-gray-700 transition-all opacity-0 group-hover:opacity-100 flex items-center justify-center"
          title="Réglages pénalité"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
        </button>
      )}

      {/* Cadenas central translucide */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        {done ? (
          <svg className="w-36 h-36 text-green-500 opacity-30" fill="currentColor" viewBox="0 0 24 24">
            <path d="M18 10h-1V7c0-2.76-2.24-5-5-5S7 4.24 7 7h2c0-1.66 1.34-3 3-3s3 1.34 3 3v3H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V12c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm0 0z" />
          </svg>
        ) : (
          <svg className="w-36 h-36 text-red-500 opacity-30" fill="currentColor" viewBox="0 0 24 24">
            <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zM9 8V6c0-1.66 1.34-3 3-3s3 1.34 3 3v2H9z" />
          </svg>
        )}
      </div>

      {/* Overlay cadenas NOIR — seulement si MON abonnement est inactif (coffre bloqué pour moi) */}
      {selfBlocked && (
        <div className="absolute inset-0 bg-black/75 z-20 rounded-2xl flex flex-col items-center justify-center gap-2">
          <svg className="w-16 h-16 text-white" fill="currentColor" viewBox="0 0 24 24">
            <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zM9 8V6c0-1.66 1.34-3 3-3s3 1.34 3 3v2H9z" />
          </svg>
          <p className="text-white font-black text-sm">Coffre bloqué</p>
          <p className="text-white/70 text-xs text-center px-4">Votre abonnement est inactif</p>
          <a href="/dashboard/abonnement" className="mt-1 px-4 py-1.5 bg-white text-black font-black text-xs rounded-lg hover:bg-gray-100 transition">Se réabonner</a>
        </div>
      )}

      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2 min-w-0">
          {/* Icône type */}
          <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${isDuo ? 'bg-purple-100 dark:bg-purple-900/30' : 'bg-yellow-100 dark:bg-yellow-900/30'}`}>
            {isDuo ? (
              <svg className="w-4 h-4 text-purple-500 dark:text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            ) : (
              <svg className="w-4 h-4 text-yellow-500 dark:text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            )}
          </div>
          <div className="min-w-0">
            <p className={`text-[10px] font-black uppercase tracking-widest mb-0.5 ${isDuo ? 'text-purple-400 dark:text-purple-500' : 'text-yellow-500 dark:text-yellow-600'}`}>
              {isDuo ? 'Duo' : 'Solo'}
            </p>
            <h3 className="text-base font-black text-gray-900 dark:text-white leading-tight truncate">{vault.name}</h3>
          </div>
        </div>

        {/* Badge statut */}
        <span className={`flex-shrink-0 text-[10px] font-black px-2 py-0.5 rounded-full ml-2 ${done ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400' : 'bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400'}`}>
          {done ? '✓ Complété' : 'En cours'}
        </span>
      </div>

      {/* Partenaire / infos */}
      {partner && (
        <p className={`text-xs mb-2 font-medium flex items-center gap-1 flex-wrap ${isDuo ? 'text-purple-500 dark:text-purple-400' : 'text-gray-500'}`}>
          <svg className="w-3 h-3 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20"><path d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z"/></svg>
          {isOwner ? 'Avec' : 'De'} {partner.name || partner.email}
          {partnerBlocked && !selfBlocked && (
            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-gray-800 text-white text-[10px] font-black rounded-md ml-1">
              <svg className="w-2.5 h-2.5" fill="currentColor" viewBox="0 0 24 24"><path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zM9 8V6c0-1.66 1.34-3 3-3s3 1.34 3 3v2H9z"/></svg>
              bloqué
            </span>
          )}
        </p>
      )}

      {isOwner && pendingInvite && !vault.partner && (
        <p className="text-xs text-amber-600 dark:text-amber-400 mb-2 font-medium flex items-center gap-1.5 bg-amber-50 dark:bg-amber-900/20 px-2.5 py-1.5 rounded-lg">
          <span className="w-1.5 h-1.5 bg-amber-400 rounded-full animate-pulse flex-shrink-0" />
          Invitation en attente — {pendingInvite.invitedEmail}
        </p>
      )}

      {vault.lockType === 'date' && vault.lockUntilDate && (
        <p className="text-[11px] text-gray-400 dark:text-gray-500 mb-2.5 flex items-center gap-1">
          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
          Déverrouillage le {new Date(vault.lockUntilDate).toLocaleDateString('fr-FR')}
        </p>
      )}

      {/* Montants */}
      <div className="flex items-end justify-between mb-2">
        <div>
          <p className="text-[10px] text-gray-400 uppercase font-bold tracking-wide">Épargné</p>
          <p className="text-xl font-black text-gray-900 dark:text-white">{fmt(vault.balanceInCents)}</p>
        </div>
        <div className="text-right">
          <p className="text-[10px] text-gray-400 uppercase font-bold tracking-wide">Objectif</p>
          <p className="text-sm font-black text-gray-500 dark:text-gray-400">{fmt(vault.goalAmount)}</p>
        </div>
      </div>

      {/* Barre progression */}
      <div className="mb-4">
        <div className="w-full bg-gray-100 dark:bg-gray-700/60 rounded-full h-2 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${done ? 'bg-gradient-to-r from-emerald-400 to-emerald-500' : isDuo ? 'bg-gradient-to-r from-purple-400 to-purple-500' : 'bg-gradient-to-r from-yellow-400 to-amber-400'}`}
            style={{ width: `${pct}%` }}
          />
        </div>
        <p className={`text-[10px] font-black mt-1 text-right ${isDuo ? 'text-purple-500 dark:text-purple-400' : 'text-yellow-600 dark:text-yellow-500'}`}>{pct}%</p>
      </div>

      {/* Actions */}
      <div className="flex gap-2">
        <button onClick={() => onDeposit(vault)}
          className={`flex-1 py-2 rounded-xl font-black text-xs transition-all ${isDuo ? 'bg-purple-500 hover:bg-purple-600 text-white' : 'bg-yellow-400 hover:bg-yellow-500 text-black'}`}>
          + Dépôt
        </button>
        <button onClick={() => onWithdraw(vault)}
          className="flex-1 py-2 rounded-xl font-black text-xs border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700 transition-all">
          Retrait
        </button>
        {isOwner && isPremium && !vault.partner && onInvite && (
          <button onClick={() => onInvite(vault)}
            className="py-2 px-3 rounded-xl border border-purple-200 dark:border-purple-800 text-purple-500 dark:text-purple-400 font-black text-xs hover:bg-purple-50 dark:hover:bg-purple-900/20 transition-all">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"/></svg>
          </button>
        )}
        {(isShared || (isOwner && vault.partner)) && onLeave && (
          <button onClick={() => onLeave(vault)}
            className="py-2 px-3 rounded-xl border border-red-200 dark:border-red-900 text-red-400 font-bold text-xs hover:bg-red-50 dark:hover:bg-red-950/30 transition-all">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/></svg>
          </button>
        )}
      </div>
    </div>
  );
}

function DepositModalInner({
  vault,
  savedCards,
  onClose,
  onSuccess,
}: {
  vault: Vault;
  savedCards: SavedCard[];
  onClose: () => void;
  onSuccess: () => void;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [amount, setAmount] = useState('');
  const [selectedPmId, setSelectedPmId] = useState<string | null>(
    savedCards.length > 0 ? savedCards[0].stripePaymentMethodId : null
  );
  const [saveCard, setSaveCard] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const pct = vault.goalAmount > 0 ? Math.min(100, Math.round((vault.balanceInCents / vault.goalAmount) * 100)) : 0;
  const amtNum = parseFloat(amount) || 0;
  const newBalance = vault.balanceInCents + amtNum * 100;
  const newPct = vault.goalAmount > 0 ? Math.min(100, Math.round((newBalance / vault.goalAmount) * 100)) : 0;
  const quickAmounts = [10, 20, 50, 100, 200];

  const brandLabel = (brand: string) => {
    const b = brand.toLowerCase();
    if (b === 'visa') return 'Visa';
    if (b === 'mastercard') return 'Mastercard';
    if (b === 'amex') return 'Amex';
    return brand.charAt(0).toUpperCase() + brand.slice(1);
  };

  const brandColor = (brand: string) => {
    const b = brand.toLowerCase();
    if (b === 'visa') return 'bg-blue-600';
    if (b === 'mastercard') return 'bg-red-500';
    if (b === 'amex') return 'bg-sky-500';
    return 'bg-gray-500';
  };

  const handlePay = async () => {
    if (!stripe || !amount || amtNum <= 0) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/vaults/${vault.id}/deposit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: amtNum }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || 'Erreur'); setLoading(false); return; }

      let confirmResult;
      if (selectedPmId) {
        confirmResult = await stripe.confirmCardPayment(data.clientSecret, { payment_method: selectedPmId });
      } else {
        const cardElement = elements?.getElement(CardElement);
        if (!cardElement) { setError('Carte introuvable, réessayez.'); setLoading(false); return; }
        confirmResult = await stripe.confirmCardPayment(data.clientSecret, { payment_method: { card: cardElement } });
      }

      if (confirmResult.error) { setError(confirmResult.error.message || 'Paiement refusé.'); setLoading(false); return; }
      if (confirmResult.paymentIntent?.status !== 'succeeded') { setError('Paiement non finalisé. Réessayez.'); setLoading(false); return; }

      const confirmRes = await fetch(`/api/vaults/${vault.id}/deposit/confirm`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paymentIntentId: confirmResult.paymentIntent.id, saveCard: !selectedPmId && saveCard }),
      });
      const confirmData = await confirmRes.json();
      if (!confirmRes.ok) { setError(confirmData.error || 'Erreur de confirmation.'); setLoading(false); return; }

      setSuccess(true);
      onSuccess();
    } catch {
      setError('Erreur réseau. Réessayez.');
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-2xl w-full max-w-sm p-10 text-center">
          <div className="w-20 h-20 bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-full flex items-center justify-center mx-auto mb-5 shadow-lg shadow-emerald-200">
            <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h3 className="text-2xl font-black text-gray-900 dark:text-white mb-1">Dépôt réussi !</h3>
          <p className="text-3xl font-black text-emerald-600 mt-2">{amount}€</p>
          <p className="text-gray-500 mt-1 text-sm">ajoutés dans <strong>{vault.name}</strong></p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={() => { if (!loading) onClose(); }}>
      <div className="bg-white dark:bg-gray-900 rounded-t-3xl sm:rounded-3xl shadow-2xl w-full max-w-md overflow-y-auto max-h-[92vh]" onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-600 to-emerald-500 px-6 pt-6 pb-5">
          <div className="flex items-start justify-between mb-4">
            <div>
              <p className="text-emerald-100 text-xs font-bold uppercase tracking-widest mb-0.5">Dépôt dans</p>
              <h3 className="text-xl font-black text-white">{vault.name}</h3>
            </div>
            <button onClick={onClose} disabled={loading} className="w-8 h-8 flex items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/30 transition">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>

          {/* Barre de progression */}
          <div className="space-y-1">
            <div className="flex justify-between text-xs text-emerald-100 font-semibold">
              <span>{fmt(vault.balanceInCents)}{amtNum > 0 && <span className="text-yellow-300"> + {amtNum}€</span>}</span>
              <span>Objectif : {fmt(vault.goalAmount)}</span>
            </div>
            <div className="w-full bg-white/20 rounded-full h-2.5 overflow-hidden">
              <div className="h-full rounded-full bg-white/40 transition-all" style={{ width: `${pct}%` }} />
              {amtNum > 0 && newPct > pct && (
                <div className="h-full rounded-full bg-yellow-300 -mt-2.5 transition-all" style={{ width: `${newPct}%` }} />
              )}
            </div>
            <div className="flex justify-between text-xs text-emerald-100">
              <span>{pct}% atteint{amtNum > 0 && newPct > pct && <span className="text-yellow-300"> → {newPct}%</span>}</span>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-5">

          {/* Montant */}
          <div>
            <label className="block text-xs font-black text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-2">Montant à déposer</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-black text-gray-400">€</span>
              <input
                type="number" value={amount}
                onChange={e => setAmount(e.target.value)}
                placeholder="0.00" min="1" step="0.01"
                className="w-full pl-10 pr-4 py-4 border-2 border-gray-200 dark:border-gray-700 rounded-2xl dark:bg-gray-800 dark:text-white text-2xl font-black focus:outline-none focus:border-emerald-500 transition"
              />
            </div>
            {/* Raccourcis montants */}
            <div className="flex gap-2 mt-2 flex-wrap">
              {quickAmounts.map(q => (
                <button key={q} type="button" onClick={() => setAmount(String(q))}
                  className={`px-3 py-1.5 rounded-xl text-sm font-bold border-2 transition ${amount === String(q) ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300' : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-emerald-300'}`}>
                  {q}€
                </button>
              ))}
            </div>
          </div>

          {/* Méthode de paiement */}
          <div>
            <label className="block text-xs font-black text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-2">Moyen de paiement</label>

            {savedCards.length > 0 && (
              <div className="space-y-2 mb-2">
                {savedCards.map(card => (
                  <button key={card.id} type="button" onClick={() => setSelectedPmId(card.stripePaymentMethodId)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl border-2 transition ${selectedPmId === card.stripePaymentMethodId ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20' : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'}`}>
                    <span className={`${brandColor(card.brand)} text-white text-xs font-black px-2 py-1 rounded-lg min-w-[52px] text-center`}>{brandLabel(card.brand)}</span>
                    <span className="flex-1 text-left">
                      <span className="font-bold text-gray-900 dark:text-white text-sm">•••• •••• •••• {card.last4}</span>
                      <span className="block text-xs text-gray-400 mt-0.5">Expire {card.expMonth.toString().padStart(2, '0')}/{card.expYear}</span>
                    </span>
                    {selectedPmId === card.stripePaymentMethodId && (
                      <svg className="w-5 h-5 text-emerald-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg>
                    )}
                  </button>
                ))}
                <button type="button" onClick={() => setSelectedPmId(null)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl border-2 border-dashed transition ${selectedPmId === null ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20' : 'border-gray-300 dark:border-gray-600 hover:border-gray-400'}`}>
                  <span className="w-10 h-8 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center text-gray-400">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                  </span>
                  <span className="text-sm font-bold text-gray-600 dark:text-gray-300">Utiliser une autre carte</span>
                  {selectedPmId === null && (
                    <svg className="w-5 h-5 text-emerald-500 ml-auto flex-shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg>
                  )}
                </button>
              </div>
            )}

            {selectedPmId === null && (
              <div className="space-y-3">
                <div className="rounded-2xl overflow-hidden border-2 border-emerald-400 shadow-sm">
                  <div className="bg-white px-4 py-4">
                    <CardElement options={{
                      style: {
                        base: {
                          fontSize: '17px',
                          color: '#111827',
                          fontFamily: '"Helvetica Neue", Helvetica, Arial, sans-serif',
                          fontWeight: '600',
                          letterSpacing: '0.025em',
                          '::placeholder': { color: '#9CA3AF' },
                        },
                        invalid: { color: '#EF4444' },
                      },
                      hidePostalCode: true,
                    }} />
                  </div>
                </div>
                <label className="flex items-start gap-3 cursor-pointer group">
                  <div className={`w-5 h-5 mt-0.5 rounded-md border-2 flex items-center justify-center flex-shrink-0 transition ${saveCard ? 'bg-emerald-500 border-emerald-500' : 'border-gray-300 dark:border-gray-600 group-hover:border-emerald-400'}`}
                    onClick={() => setSaveCard(!saveCard)}>
                    {saveCard && <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
                  </div>
                  <span className="text-sm text-gray-600 dark:text-gray-400 leading-snug">
                    <span className="font-semibold text-gray-800 dark:text-gray-200">Enregistrer cette carte</span><br/>
                    <span className="text-xs">Pour vos prochains dépôts, sélectionnez-la en un clic</span>
                  </span>
                </label>
              </div>
            )}
          </div>

          {error && (
            <div className="flex items-start gap-2 p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-xl">
              <svg className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" /></svg>
              <p className="text-sm font-semibold text-red-600 dark:text-red-400">{error}</p>
            </div>
          )}

          {/* Récapitulatif + bouton */}
          {amtNum > 0 && (
            <div className="bg-gray-50 dark:bg-gray-800 rounded-2xl p-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-500 font-semibold">Total à payer maintenant</p>
                <p className="text-2xl font-black text-gray-900 dark:text-white">{amtNum.toFixed(2)}€</p>
              </div>
              <svg className="w-6 h-6 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 8l4 4m0 0l-4 4m4-4H3" /></svg>
              <div className="text-right">
                <p className="text-xs text-gray-500 font-semibold">Nouveau solde</p>
                <p className="text-2xl font-black text-emerald-600">{fmt(newBalance)}</p>
              </div>
            </div>
          )}

          <button onClick={handlePay} disabled={loading || !stripe || amtNum <= 0}
            className="w-full py-4 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-black text-base rounded-2xl disabled:opacity-40 flex items-center justify-center gap-2 hover:shadow-lg hover:shadow-emerald-200 dark:hover:shadow-emerald-900/30 transition-all">
            {loading ? (
              <><span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" /> Paiement en cours...</>
            ) : (
              <>{amtNum > 0 ? `Déposer ${amtNum.toFixed(2)}€ maintenant` : 'Entrez un montant'}</>
            )}
          </button>

        </div>
      </div>
    </div>
  );
}

function WithdrawModalInner({
  vault, savedCards, onClose, onSuccess,
}: {
  vault: Vault; savedCards: SavedCard[];
  onClose: () => void; onSuccess: () => void;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [step, setStep] = useState<'form' | 'penalty' | 'awaiting'>('form');
  const [amount, setAmount] = useState('');
  const [code, setCode] = useState('');
  const [penaltyClientSecret, setPenaltyClientSecret] = useState('');
  const [penaltyPaymentIntentId, setPenaltyPaymentIntentId] = useState('');
  const [penaltyAmountEur, setPenaltyAmountEur] = useState<number>(vault.penaltyAmount ? vault.penaltyAmount / 100 : 3.50);
  const [selectedPmId, setSelectedPmId] = useState<string | null>(savedCards[0]?.stripePaymentMethodId ?? null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const isDuo = !!(vault.partner || vault.user);

  const brandLabel = (b: string) => ({ visa: 'Visa', mastercard: 'Mastercard', amex: 'Amex' }[b.toLowerCase()] ?? b);
  const brandColor = (b: string) => ({ visa: 'bg-blue-600', mastercard: 'bg-red-500', amex: 'bg-sky-500' }[b.toLowerCase()] ?? 'bg-gray-500');

  const doWithdrawOrRequest = async (penaltyPiId?: string) => {
    if (!isDuo) {
      // Coffre solo → retrait direct (ancien flow)
      const wRes = await fetch(`/api/vaults/${vault.id}/withdraw`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: parseFloat(amount), unlockCode: code, penaltyPaymentIntentId: penaltyPiId }),
      });
      const wData = await wRes.json();
      if (!wRes.ok) { setError(wData.error || 'Erreur'); return; }
      setSuccess(true); onSuccess();
    } else {
      // Coffre duo → demande d'approbation (ou retrait direct si partenaire sans abonnement)
      const rRes = await fetch(`/api/vaults/${vault.id}/withdraw/request`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: parseFloat(amount), unlockCode: code, penaltyPaymentIntentId: penaltyPiId }),
      });
      const rData = await rRes.json();
      // requiresPenalty peut revenir en 200 ou 4xx
      if (rData.requiresPenalty) {
        setPenaltyClientSecret(rData.clientSecret);
        if (rData.penaltyAmountEur) setPenaltyAmountEur(rData.penaltyAmountEur);
        setStep('penalty');
        return;
      }
      if (!rRes.ok) {
        setError(rData.error || 'Erreur');
        return;
      }
      if (rData.directWithdraw) {
        setSuccess(true); onSuccess();
      } else if (rData.requiresApproval) {
        setStep('awaiting');
      }
    }
  };

  const handleCheck = async () => {
    if (!amount || parseFloat(amount) <= 0 || !code) return;
    setLoading(true); setError('');
    try {
      if (!isDuo) {
        // Coffre solo → ancien flow avec check
        const res = await fetch(`/api/vaults/${vault.id}/withdraw/check`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ amount: parseFloat(amount), unlockCode: code }),
        });
        const data = await res.json();
        if (!res.ok) { setError(data.error || 'Erreur'); return; }
        if (!data.requiresPenalty) {
          await doWithdrawOrRequest();
        } else {
          setPenaltyClientSecret(data.clientSecret);
          if (data.penaltyAmountEur) setPenaltyAmountEur(data.penaltyAmountEur);
          setStep('penalty');
        }
      } else {
        // Coffre duo → appel direct à request (gère la pénalité et l'approbation)
        await doWithdrawOrRequest();
      }
    } catch { setError('Erreur réseau'); }
    finally { setLoading(false); }
  };

  const handlePenaltyPay = async () => {
    if (!stripe || !penaltyClientSecret) return;
    setLoading(true); setError('');
    try {
      let confirmResult;
      if (selectedPmId) {
        confirmResult = await stripe.confirmCardPayment(penaltyClientSecret, { payment_method: selectedPmId });
      } else {
        const cardEl = elements?.getElement(CardElement);
        if (!cardEl) { setError('Carte introuvable'); return; }
        confirmResult = await stripe.confirmCardPayment(penaltyClientSecret, { payment_method: { card: cardEl } });
      }
      if (confirmResult.error) { setError(confirmResult.error.message || 'Paiement refusé'); return; }
      if (confirmResult.paymentIntent?.status !== 'succeeded') { setError('Paiement non finalisé'); return; }

      const piId = confirmResult.paymentIntent.id;
      setPenaltyPaymentIntentId(piId);
      await doWithdrawOrRequest(piId);
    } catch { setError('Erreur réseau'); }
    finally { setLoading(false); }
  };

  if (success) {
    return (
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-2xl w-full max-w-sm p-10 text-center">
          <div className="w-20 h-20 bg-emerald-100 dark:bg-emerald-900/40 rounded-full flex items-center justify-center mx-auto mb-5">
            <svg className="w-10 h-10 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg>
          </div>
          <h3 className="text-2xl font-black text-gray-900 dark:text-white mb-1">Retrait effectué !</h3>
          <p className="text-3xl font-black text-red-500 mt-2">{amount}€</p>
          <p className="text-gray-500 mt-1 text-sm">retiré de <strong>{vault.name}</strong></p>
        </div>
      </div>
    );
  }

  if (step === 'awaiting') {
    return (
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-2xl w-full max-w-sm p-10 text-center">
          <div className="w-20 h-20 bg-orange-100 dark:bg-orange-900/40 rounded-full flex items-center justify-center mx-auto mb-5">
            <svg className="w-10 h-10 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
          </div>
          <h3 className="text-2xl font-black text-gray-900 dark:text-white mb-2">Demande envoyée</h3>
          <p className="text-gray-500 text-sm mb-1">Votre partenaire doit approuver le retrait de</p>
          <p className="text-3xl font-black text-orange-500">{amount}€</p>
          <p className="text-gray-400 text-xs mt-3">Un email lui a été envoyé. La demande expire dans <strong>48h</strong>.</p>
          <button onClick={onClose} className="mt-6 w-full py-3 border-2 border-gray-200 dark:border-gray-700 font-black rounded-xl text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition">
            Fermer
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={() => { if (!loading) onClose(); }}>
      <div className="bg-white dark:bg-gray-900 rounded-t-3xl sm:rounded-3xl shadow-2xl w-full max-w-md overflow-y-auto max-h-[92vh]" onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div className={`px-6 pt-6 pb-5 ${step === 'penalty' ? 'bg-gradient-to-r from-red-600 to-red-500' : 'bg-gradient-to-r from-gray-700 to-gray-600'}`}>
          <div className="flex items-start justify-between mb-1">
            <div>
              <p className="text-white/70 text-xs font-bold uppercase tracking-widest mb-0.5">{step === 'penalty' ? 'Pénalité requise' : 'Retrait de'}</p>
              <h3 className="text-xl font-black text-white">{vault.name}</h3>
            </div>
            <button onClick={onClose} disabled={loading} className="w-8 h-8 flex items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/30 transition">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>
          <p className="text-white/60 text-xs mt-1">Disponible : {fmt(vault.balanceInCents)}</p>
        </div>

        <div className="p-6 space-y-5">
          {step === 'form' && (
            <>
              {vault.balanceInCents < vault.goalAmount && (
                <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-xl border border-red-200 dark:border-red-800 flex items-start gap-3">
                  <svg className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
                  <div>
                    <p className="text-sm font-black text-red-700 dark:text-red-400">Retrait anticipé</p>
                    <p className="text-xs text-red-600 dark:text-red-500 mt-0.5">Une pénalité de <strong>{penaltyAmountEur.toFixed(2)}€</strong> sera prélevée sur votre carte avant le retrait.</p>
                  </div>
                </div>
              )}
              <div>
                <label className="block text-xs font-black text-gray-500 uppercase tracking-widest mb-2">Montant à retirer</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-black text-gray-400">€</span>
                  <input type="number" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0.00" min="0.01" step="0.01"
                    className="w-full pl-10 pr-4 py-4 border-2 border-gray-200 dark:border-gray-700 rounded-2xl dark:bg-gray-800 dark:text-white text-2xl font-black focus:outline-none focus:border-red-400 transition" />
                </div>
                <div className="flex gap-2 mt-2">
                  {[25, 50, 100].map(pct => {
                    const val = Math.floor((vault.balanceInCents / 100) * pct / 100);
                    return val > 0 ? (
                      <button key={pct} onClick={() => setAmount(String(val))}
                        className={`px-3 py-1.5 rounded-xl text-sm font-bold border-2 transition ${amount === String(val) ? 'border-red-400 bg-red-50 dark:bg-red-900/20 text-red-600' : 'border-gray-200 dark:border-gray-700 text-gray-500 hover:border-red-300'}`}>
                        {pct}%
                      </button>
                    ) : null;
                  })}
                </div>
              </div>
              <div>
                <label className="block text-xs font-black text-gray-500 uppercase tracking-widest mb-2">Code secret</label>
                <input type="password" value={code} onChange={e => setCode(e.target.value)} placeholder="Votre code de déverrouillage"
                  className="w-full px-4 py-4 border-2 border-gray-200 dark:border-gray-700 rounded-2xl dark:bg-gray-800 dark:text-white font-bold focus:outline-none focus:border-red-400 transition" />
              </div>
              {error && <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 rounded-xl text-sm font-bold text-red-600 dark:text-red-400">{error}</div>}
              <button onClick={handleCheck} disabled={!amount || parseFloat(amount) <= 0 || !code || loading}
                className="w-full py-4 bg-gradient-to-r from-red-500 to-red-400 text-white font-black text-base rounded-2xl disabled:opacity-40 flex items-center justify-center gap-2 transition-all">
                {loading ? <><span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" /> Vérification...</> : 'Confirmer le retrait'}
              </button>
            </>
          )}

          {step === 'penalty' && (
            <>
              <div className="p-5 bg-red-50 dark:bg-red-900/20 rounded-2xl border-2 border-red-200 dark:border-red-800 text-center">
                <p className="text-4xl font-black text-red-600 mb-1">{penaltyAmountEur.toFixed(2)}€</p>
                <p className="text-sm font-bold text-red-700 dark:text-red-400">Pénalité de rupture de coffre</p>
                <p className="text-xs text-red-500 mt-1">Ce montant sera encaissé avant de traiter votre retrait de <strong>{amount}€</strong>.</p>
              </div>

              <div>
                <label className="block text-xs font-black text-gray-500 uppercase tracking-widest mb-2">Moyen de paiement</label>
                {savedCards.length > 0 && (
                  <div className="space-y-2 mb-2">
                    {savedCards.map(card => (
                      <button key={card.id} onClick={() => setSelectedPmId(card.stripePaymentMethodId)}
                        className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl border-2 transition ${selectedPmId === card.stripePaymentMethodId ? 'border-red-400 bg-red-50 dark:bg-red-900/20' : 'border-gray-200 dark:border-gray-700 hover:border-gray-300'}`}>
                        <span className={`${brandColor(card.brand)} text-white text-xs font-black px-2 py-1 rounded-lg min-w-[52px] text-center`}>{brandLabel(card.brand)}</span>
                        <span className="flex-1 text-left">
                          <span className="font-bold text-gray-900 dark:text-white text-sm">•••• {card.last4}</span>
                          <span className="block text-xs text-gray-400">{card.expMonth.toString().padStart(2,'0')}/{card.expYear}</span>
                        </span>
                        {selectedPmId === card.stripePaymentMethodId && <svg className="w-5 h-5 text-red-500" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg>}
                      </button>
                    ))}
                    <button onClick={() => setSelectedPmId(null)}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl border-2 border-dashed transition ${selectedPmId === null ? 'border-red-400 bg-red-50 dark:bg-red-900/20' : 'border-gray-300 dark:border-gray-600 hover:border-gray-400'}`}>
                      <span className="text-xs font-bold text-gray-500">+ Nouvelle carte</span>
                    </button>
                  </div>
                )}
                {(selectedPmId === null || savedCards.length === 0) && (
                  <div className="p-3 border-2 border-gray-200 dark:border-gray-700 rounded-2xl">
                    <CardElement options={{ style: { base: { fontSize: '16px', color: '#374151' } } }} />
                  </div>
                )}
              </div>

              {error && <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 rounded-xl text-sm font-bold text-red-600 dark:text-red-400">{error}</div>}
              <button onClick={handlePenaltyPay} disabled={loading || !stripe}
                className="w-full py-4 bg-gradient-to-r from-red-600 to-red-500 text-white font-black text-base rounded-2xl disabled:opacity-40 flex items-center justify-center gap-2 transition-all">
                {loading ? <><span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" /> Paiement en cours...</> : `Payer ${penaltyAmountEur.toFixed(2)}€ et retirer`}
              </button>
              <button onClick={() => { setStep('form'); setError(''); }} className="w-full py-2 text-sm text-gray-400 hover:text-gray-600 font-semibold">
                ← Revenir
              </button>
            </>
          )}

        </div>
      </div>
    </div>
  );
}

export default function CoffrePage() {
  const _cached = pageCache.get<{ vaults: Vault[]; sharedVaults: Vault[]; invitations: Invitation[]; userId: string }>(CACHE_KEY);
  const [vaults, setVaults] = useState<Vault[]>(_cached?.vaults ?? []);
  const [sharedVaults, setSharedVaults] = useState<Vault[]>(_cached?.sharedVaults ?? []);
  const [invitations, setInvitations] = useState<Invitation[]>(_cached?.invitations ?? []);
  const [withdrawRequests, setWithdrawRequests] = useState<WithdrawRequest[]>([]);
  const [myUserId, setMyUserId] = useState(_cached?.userId ?? '');
  const [loading, setLoading] = useState(!_cached);
  const [subscriptionActive, setSubscriptionActive] = useState(false);
  const [isPremium, setIsPremium] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Create form
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newVaultType, setNewVaultType] = useState<'solo' | 'duo' | null>(null);
  const [newName, setNewName] = useState('');
  const [newGoal, setNewGoal] = useState('');
  const [newLockType, setNewLockType] = useState('goal');
  const [newLockDate, setNewLockDate] = useState('');
  const [newUnlockCode, setNewUnlockCode] = useState('');
  const [creating, setCreating] = useState(false);
  const [newDuoEmail, setNewDuoEmail] = useState('');
  const [duoLookup, setDuoLookup] = useState<{found:boolean;eligible:boolean;name?:string;reason?:string}|null>(null);
  const [duoLookupLoading, setDuoLookupLoading] = useState(false);

  // Invite modal
  const [inviteVault, setInviteVault] = useState<Vault | null>(null);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviting, setInviting] = useState(false);

  // Deposit modal
  const [depositVault, setDepositVault] = useState<Vault | null>(null);
  const [savedCards, setSavedCards] = useState<SavedCard[]>([]);

  // Withdraw modal
  const [withdrawVault, setWithdrawVault] = useState<Vault | null>(null);
  const [withdrawSavedCards, setWithdrawSavedCards] = useState<SavedCard[]>([]);

  // Penalty settings modal
  const [penaltyVault, setPenaltyVault] = useState<Vault | null>(null);
  const [penaltyInput, setPenaltyInput] = useState('');
  const [penaltySaving, setPenaltySaving] = useState(false);

  const fetchAll = useCallback(async () => {
    try {
      const [vRes, iRes] = await Promise.all([
        fetch('/api/vaults'),
        fetch('/api/invitations'),
      ]);
      if (vRes.ok) {
        const d = await vRes.json();
        setVaults(d.vaults || []);
        setSharedVaults(d.sharedVaults || []);
        setSubscriptionActive(d.subscriptionActive || false);
        setIsPremium(d.isPremium || false);
        if (d.userId) setMyUserId(d.userId);
        pageCache.set(CACHE_KEY, { vaults: d.vaults || [], sharedVaults: d.sharedVaults || [], invitations: [], userId: d.userId || '' });

        // Charger les demandes de retrait en attente pour tous les coffres duo
        const allDuoVaults = [
          ...(d.vaults || []).filter((v: Vault) => v.partner || v.invitations?.length),
          ...(d.sharedVaults || []),
        ];
        const requests: WithdrawRequest[] = [];
        await Promise.all(
          allDuoVaults.map(async (v: Vault) => {
            try {
              const r = await fetch(`/api/vaults/${v.id}/withdraw/request`);
              if (r.ok) {
                const rd = await r.json();
                requests.push(...(rd.requests || []));
              }
            } catch {}
          })
        );
        setWithdrawRequests(requests);
      }
      if (iRes.ok) {
        const d = await iRes.json();
        setInvitations(d.invitations || []);
      }
    } catch { setError('Erreur lors du chargement'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Lookup email partenaire avec debounce
  useEffect(() => {
    setDuoLookup(null);
    const email = newDuoEmail.trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return;
    const timer = setTimeout(async () => {
      setDuoLookupLoading(true);
      try {
        const res = await fetch(`/api/users/lookup?email=${encodeURIComponent(email)}`);
        if (res.ok) setDuoLookup(await res.json());
      } catch {}
      finally { setDuoLookupLoading(false); }
    }, 600);
    return () => clearTimeout(timer);
  }, [newDuoEmail]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName || !newGoal || !newUnlockCode) return;
    setCreating(true);
    try {
      const payload: Record<string, unknown> = {
        name: newName,
        goalAmount: parseFloat(newGoal),
        lockType: newLockType,
        lockUntilDate: newLockType === 'date' ? newLockDate : null,
        unlockCode: newUnlockCode,
      };
      if (newVaultType === 'duo' && newDuoEmail.trim()) {
        payload.partnerEmail = newDuoEmail.trim();
      }
      const res = await fetch('/api/vaults', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        if (newVaultType === 'duo') {
          setSuccess(`Coffre Duo créé avec ${duoLookup?.name || newDuoEmail} ! Il peut maintenant y déposer.`);
        } else {
          setSuccess('Coffre créé avec succès !');
        }
        setNewName(''); setNewGoal(''); setNewUnlockCode(''); setNewLockDate('');
        setNewDuoEmail(''); setDuoLookup(null); setNewVaultType(null);
        setShowCreateForm(false); fetchAll();
      } else {
        const d = await res.json(); setError(d.error || 'Erreur');
      }
    } catch { setError('Erreur réseau'); }
    finally { setCreating(false); }
  };

  const handleInvite = async () => {
    if (!inviteVault || !inviteEmail) return;
    setInviting(true);
    try {
      const res = await fetch(`/api/vaults/${inviteVault.id}/invite`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: inviteEmail }),
      });
      const d = await res.json();
      if (res.ok) {
        setSuccess(`Invitation envoyée à ${inviteEmail}. Dès qu'ils se connectent, ils verront l'invitation.`);
        setInviteVault(null); setInviteEmail('');
      } else { setError(d.error || 'Erreur'); }
    } catch { setError('Erreur réseau'); }
    finally { setInviting(false); }
  };

  const handleInvitationRespond = async (token: string, action: 'accept' | 'decline') => {
    try {
      const res = await fetch(`/api/invitations/${token}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      const d = await res.json();
      if (res.ok) {
        setSuccess(action === 'accept' ? 'Coffre rejoint ! Vous pouvez maintenant y déposer.' : 'Invitation refusée.');
        fetchAll();
      } else { setError(d.error || 'Erreur'); }
    } catch { setError('Erreur réseau'); }
  };

  const handleWithdrawRespond = async (req: WithdrawRequest, action: 'approve' | 'reject') => {
    try {
      const res = await fetch(`/api/vaults/${req.vaultId}/withdraw/request/${req.id}/respond`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      const d = await res.json();
      if (res.ok) {
        const amt = (req.amountInCents / 100).toFixed(2);
        setSuccess(action === 'approve' ? `Retrait de ${amt}€ approuvé et effectué.` : 'Demande de retrait refusée.');
        fetchAll();
      } else { setError(d.error || 'Erreur'); }
    } catch { setError('Erreur réseau'); }
  };

  const handleLeave = async (vault: Vault) => {
    if (!confirm('Confirmer ? Le coffre deviendra solo.')) return;
    try {
      const res = await fetch(`/api/vaults/${vault.id}/leave`, { method: 'DELETE' });
      if (res.ok) { setSuccess('Coffre dissocié.'); fetchAll(); }
      else { const d = await res.json(); setError(d.error || 'Erreur'); }
    } catch { setError('Erreur réseau'); }
  };

  const openDepositModal = async (vault: Vault) => {
    setDepositVault(vault);
    try {
      const res = await fetch('/api/payment-methods');
      if (res.ok) {
        const d = await res.json();
        const cards: SavedCard[] = d.methods || [];
        setSavedCards(cards);
      }
    } catch {
      setSavedCards([]);
    }
  };

  const openWithdrawModal = async (vault: Vault) => {
    setWithdrawVault(vault);
    try {
      const res = await fetch('/api/payment-methods');
      if (res.ok) { const d = await res.json(); setWithdrawSavedCards(d.methods || []); }
    } catch { setWithdrawSavedCards([]); }
  };

  const handlePenaltySave = async () => {
    if (!penaltyVault || !penaltyInput) return;
    const amt = parseFloat(penaltyInput);
    if (isNaN(amt) || amt < 1 || amt > 500) return;
    setPenaltySaving(true);
    try {
      const res = await fetch(`/api/vaults/${penaltyVault.id}/penalty`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ penaltyAmount: amt }),
      });
      if (res.ok) {
        setSuccess('Pénalité mise à jour avec succès.');
        setPenaltyVault(null);
        setPenaltyInput('');
        fetchAll();
      } else {
        const d = await res.json();
        setError(d.error || 'Erreur lors de la sauvegarde');
      }
    } catch { setError('Erreur réseau'); }
    finally { setPenaltySaving(false); }
  };

  if (loading) return <div className="flex justify-center py-20"><div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div className="space-y-6">
      {/* Messages */}
      {success && <div className="p-4 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-300 rounded-xl text-emerald-700 dark:text-emerald-300 font-semibold flex justify-between"><span>{success}</span><button onClick={() => setSuccess('')} className="ml-4 opacity-60 hover:opacity-100">✕</button></div>}
      {error && <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-300 rounded-xl text-red-700 dark:text-red-300 font-semibold flex justify-between"><span>{error}</span><button onClick={() => setError('')} className="ml-4 opacity-60 hover:opacity-100">✕</button></div>}

      {/* Invitations en attente */}
      {invitations.length > 0 && (
        <div className="bg-purple-50 dark:bg-purple-900/20 border-2 border-purple-300 dark:border-purple-700 rounded-xl p-5 space-y-3">
          <h3 className="font-black text-purple-800 dark:text-purple-300 flex items-center gap-2">
            Invitations en attente ({invitations.length})
          </h3>
          {invitations.map(inv => (
            <div key={inv.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between bg-white dark:bg-gray-800 rounded-lg p-4 gap-3">
              <div className="min-w-0">
                <p className="font-bold text-gray-900 dark:text-white truncate">{inv.vault.name}</p>
                <p className="text-xs text-gray-500">Invité par <strong>{inv.vault.user.name || inv.vault.user.email}</strong> • Objectif : {fmt(inv.vault.goalAmount)}</p>
              </div>
              <div className="flex gap-2 flex-shrink-0">
                <button onClick={() => handleInvitationRespond(inv.token, 'accept')} className="px-4 py-2 bg-emerald-500 text-white font-black rounded-lg text-sm hover:bg-emerald-600 transition">
                  Rejoindre
                </button>
                <button onClick={() => handleInvitationRespond(inv.token, 'decline')} className="px-4 py-2 border-2 border-gray-300 text-gray-600 dark:text-gray-400 font-bold rounded-lg text-sm hover:bg-gray-100 dark:hover:bg-gray-700 transition">
                  Refuser
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Demandes de retrait en attente d'approbation — uniquement celles du partenaire */}
      {withdrawRequests.filter(r => r.requester.id !== myUserId).length > 0 && (
        <div className="bg-orange-50 dark:bg-orange-900/20 border-2 border-orange-300 dark:border-orange-700 rounded-xl p-5 space-y-3">
          <h3 className="font-black text-orange-800 dark:text-orange-300 flex items-center gap-2">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
            Demandes de retrait ({withdrawRequests.filter(r => r.requester.id !== myUserId).length})
          </h3>
          {withdrawRequests.filter(r => r.requester.id !== myUserId).map(req => {
            const vault = [...vaults, ...sharedVaults].find(v => v.id === req.vaultId);
            return (
              <div key={req.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between bg-white dark:bg-gray-800 rounded-lg p-4 gap-3">
                <div className="min-w-0">
                  <p className="font-bold text-gray-900 dark:text-white truncate">
                    {vault?.name || 'Coffre'} — {(req.amountInCents / 100).toFixed(2)}€
                  </p>
                  <p className="text-xs text-gray-500">
                    Demandé par <strong>{req.requester.name || req.requester.email}</strong>
                    {req.isBreakingRules && <span className="text-orange-500 ml-1">· retrait anticipé</span>}
                  </p>
                </div>
                <div className="flex gap-2 flex-shrink-0">
                  <button onClick={() => handleWithdrawRespond(req, 'approve')} className="px-4 py-2 bg-emerald-500 text-white font-black rounded-lg text-sm hover:bg-emerald-600 transition">
                    Approuver
                  </button>
                  <button onClick={() => handleWithdrawRespond(req, 'reject')} className="px-4 py-2 border-2 border-gray-300 text-gray-600 dark:text-gray-400 font-bold rounded-lg text-sm hover:bg-gray-100 dark:hover:bg-gray-700 transition">
                    Refuser
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-black text-gray-900 dark:text-white">Mes Coffres</h1>
          <p className="text-sm text-gray-500 mt-1">
            {vaults.filter(v => !v.partner && !v.invitations?.length).length} solo · {vaults.filter(v => v.partner || v.invitations?.length).length + sharedVaults.length} duo
          </p>
        </div>
        {subscriptionActive ? (
          <button onClick={() => { setShowCreateForm(!showCreateForm); setNewVaultType(null); }} className="px-5 py-2.5 bg-gradient-to-r from-emerald-500 to-yellow-400 text-black font-black rounded-xl hover:shadow-lg transition text-sm">
            + Nouveau coffre
          </button>
        ) : (
          <a href="/dashboard/abonnement" className="px-5 py-2.5 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 font-bold rounded-xl border-2 border-dashed border-gray-300 text-sm">
            S'abonner pour créer
          </a>
        )}
      </div>

      {!subscriptionActive && (
        <div className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-300 rounded-xl p-5 flex items-center gap-4">
          <div className="flex-1">
            <p className="font-black text-gray-900 dark:text-white">Aucun abonnement actif</p>
            <p className="text-sm text-gray-600 dark:text-gray-400">Souscrivez pour créer et gérer vos coffres.</p>
          </div>
          <a href="/dashboard/abonnement" className="px-4 py-2 bg-gradient-to-r from-emerald-500 to-yellow-400 text-black font-black rounded-lg text-sm whitespace-nowrap">Voir les offres</a>
        </div>
      )}

      {/* Création — étape 1 : choix du type */}
      {showCreateForm && !newVaultType && (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-black text-gray-900 dark:text-white">Quel type de coffre ?</h3>
            <button onClick={() => setShowCreateForm(false)} className="text-gray-400 hover:text-gray-600">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">

            {/* Solo — jaune */}
            <button
              onClick={() => setNewVaultType('solo')}
              className="group relative flex flex-col items-center gap-4 p-7 rounded-2xl border-2 border-yellow-300 dark:border-yellow-600 bg-gradient-to-b from-yellow-50 to-white dark:from-yellow-900/20 dark:to-gray-800 hover:shadow-xl hover:border-yellow-400 hover:-translate-y-0.5 transition-all"
            >
              <div className="w-16 h-16 bg-gradient-to-br from-yellow-400 to-yellow-500 rounded-2xl flex items-center justify-center shadow-lg shadow-yellow-200 dark:shadow-yellow-900/30">
                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
              <div className="text-center">
                <p className="text-lg font-black text-gray-900 dark:text-white">Coffre Solo</p>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Épargne seul vers ton objectif. Privé et personnel.</p>
              </div>
              <span className="absolute bottom-3 right-3 w-7 h-7 bg-yellow-400 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition">
                <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" /></svg>
              </span>
            </button>

            {/* Duo — violet */}
            {isPremium ? (
              <button
                onClick={() => setNewVaultType('duo')}
                className="group relative flex flex-col items-center gap-4 p-7 rounded-2xl border-2 border-purple-300 dark:border-purple-600 bg-gradient-to-b from-purple-50 to-white dark:from-purple-900/20 dark:to-gray-800 hover:shadow-xl hover:border-purple-400 hover:-translate-y-0.5 transition-all"
              >
                <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-purple-700 rounded-2xl flex items-center justify-center shadow-lg shadow-purple-200 dark:shadow-purple-900/30">
                  <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                </div>
                <div className="text-center">
                  <p className="text-lg font-black text-gray-900 dark:text-white">Coffre Duo</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Épargne à deux avec un partenaire. Objectif commun.</p>
                </div>
                <span className="absolute bottom-3 right-3 w-7 h-7 bg-purple-500 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition">
                  <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" /></svg>
                </span>
              </button>
            ) : (
              <div className="relative flex flex-col items-center gap-4 p-7 rounded-2xl border-2 border-dashed border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/20 cursor-not-allowed opacity-50">
                <div className="w-16 h-16 bg-gray-200 dark:bg-gray-700 rounded-2xl flex items-center justify-center">
                  <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                </div>
                <div className="text-center">
                  <p className="text-lg font-black text-gray-500">Coffre Duo</p>
                  <p className="text-sm text-gray-400 mt-1">Réservé Premium / Annuel.</p>
                  <a href="/dashboard/abonnement" onClick={e => e.stopPropagation()} className="text-sm text-purple-500 font-bold underline mt-2 block">Passer Premium →</a>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Création — étape 2 : formulaire Solo */}
      {showCreateForm && newVaultType === 'solo' && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl border-2 border-yellow-300 dark:border-yellow-700 p-6">
          <div className="flex items-center gap-3 mb-5">
            <button onClick={() => setNewVaultType(null)} className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200 dark:border-gray-600 text-gray-400 hover:text-gray-700 transition">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
            </button>
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 bg-gradient-to-br from-yellow-400 to-yellow-500 rounded-lg flex items-center justify-center">
                <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
              </span>
              <h3 className="text-xl font-black text-gray-900 dark:text-white">Nouveau Coffre Solo</h3>
            </div>
          </div>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold mb-1.5 text-gray-700 dark:text-gray-300">Nom *</label>
                <input type="text" value={newName} onChange={e => setNewName(e.target.value)} placeholder="ex: Vacances" className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white focus:outline-none focus:border-emerald-500" required />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1.5 text-gray-700 dark:text-gray-300">Objectif (€) *</label>
                <input type="number" value={newGoal} onChange={e => setNewGoal(e.target.value)} placeholder="5000" className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white focus:outline-none focus:border-emerald-500" required />
              </div>
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1.5 text-gray-700 dark:text-gray-300">Type de verrou</label>
              <select value={newLockType} onChange={e => setNewLockType(e.target.value)} className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white focus:outline-none focus:border-emerald-500">
                <option value="goal">Objectif atteint</option>
                <option value="date">Date précise</option>
              </select>
            </div>
            {newLockType === 'date' && (
              <div>
                <label className="block text-sm font-semibold mb-1.5 text-gray-700 dark:text-gray-300">Date de déverrouillage</label>
                <input type="date" value={newLockDate} onChange={e => setNewLockDate(e.target.value)} className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white focus:outline-none focus:border-emerald-500" required />
              </div>
            )}
            <div>
              <label className="block text-sm font-semibold mb-1.5 text-gray-700 dark:text-gray-300">Code secret *</label>
              <input type="password" value={newUnlockCode} onChange={e => setNewUnlockCode(e.target.value)} placeholder="Code pour retirer" className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white focus:outline-none focus:border-emerald-500" required />
            </div>
            <div className="flex gap-3">
              <button type="submit" disabled={creating} className="flex-1 py-3 bg-gradient-to-r from-yellow-400 to-yellow-500 text-black font-black rounded-xl text-sm hover:shadow-lg hover:opacity-90 disabled:opacity-50 transition-all">
                {creating ? 'Création...' : '+ Créer le coffre Solo'}
              </button>
              <button type="button" onClick={() => { setShowCreateForm(false); setNewVaultType(null); }} className="flex-1 py-2.5 border-2 border-gray-300 dark:border-gray-600 font-bold rounded-lg text-gray-700 dark:text-gray-300">
                Annuler
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Création — étape 2 : formulaire Duo */}
      {showCreateForm && newVaultType === 'duo' && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl border-2 border-purple-300 dark:border-purple-700 p-6">
          <div className="flex items-center gap-3 mb-5">
            <button onClick={() => setNewVaultType(null)} className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200 dark:border-gray-600 text-gray-400 hover:text-gray-700 transition">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
            </button>
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 bg-gradient-to-br from-purple-500 to-purple-700 rounded-lg flex items-center justify-center">
                <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
              </span>
              <h3 className="text-xl font-black text-gray-900 dark:text-white">Nouveau Coffre Duo</h3>
            </div>
          </div>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold mb-1.5 text-gray-700 dark:text-gray-300">Nom *</label>
                <input type="text" value={newName} onChange={e => setNewName(e.target.value)} placeholder="ex: Vacances en couple" className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white focus:outline-none focus:border-purple-500" required />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1.5 text-gray-700 dark:text-gray-300">Objectif (€) *</label>
                <input type="number" value={newGoal} onChange={e => setNewGoal(e.target.value)} placeholder="5000" className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white focus:outline-none focus:border-purple-500" required />
              </div>
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1.5 text-gray-700 dark:text-gray-300">Type de verrou</label>
              <select value={newLockType} onChange={e => setNewLockType(e.target.value)} className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white focus:outline-none focus:border-purple-500">
                <option value="goal">Objectif atteint</option>
                <option value="date">Date précise</option>
              </select>
            </div>
            {newLockType === 'date' && (
              <div>
                <label className="block text-sm font-semibold mb-1.5 text-gray-700 dark:text-gray-300">Date de déverrouillage</label>
                <input type="date" value={newLockDate} onChange={e => setNewLockDate(e.target.value)} className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white focus:outline-none focus:border-purple-500" required />
              </div>
            )}
            <div>
              <label className="block text-sm font-semibold mb-1.5 text-gray-700 dark:text-gray-300">Code secret *</label>
              <input type="password" value={newUnlockCode} onChange={e => setNewUnlockCode(e.target.value)} placeholder="Code pour retirer" className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white focus:outline-none focus:border-purple-500" required />
            </div>

            {/* Email partenaire — obligatoire pour un coffre duo */}
            <div className="border-2 border-purple-200 dark:border-purple-700 rounded-xl p-4 bg-purple-50/50 dark:bg-purple-950/20 space-y-2">
              <label className="block text-sm font-black text-purple-700 dark:text-purple-300">Email du partenaire *</label>
              <div className="relative">
                <input
                  type="email"
                  value={newDuoEmail}
                  onChange={e => { setNewDuoEmail(e.target.value); setDuoLookup(null); }}
                  placeholder="email@exemple.com"
                  className={`w-full px-4 pr-9 py-2.5 border rounded-lg dark:bg-gray-700 dark:text-white focus:outline-none transition text-sm ${
                    duoLookup?.found && duoLookup?.eligible
                      ? 'border-emerald-400 focus:border-emerald-500 bg-emerald-50 dark:bg-emerald-950/20'
                      : duoLookup && (!duoLookup.found || !duoLookup.eligible)
                      ? 'border-red-400 focus:border-red-500 bg-red-50 dark:bg-red-950/20'
                      : 'border-purple-200 dark:border-purple-700 focus:border-purple-500'
                  }`}
                  required
                />
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                  {duoLookupLoading && <span className="w-4 h-4 border-2 border-purple-400 border-t-transparent rounded-full animate-spin block" />}
                  {!duoLookupLoading && duoLookup?.found && duoLookup?.eligible && (
                    <svg className="w-4 h-4 text-emerald-500" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg>
                  )}
                  {!duoLookupLoading && duoLookup && (!duoLookup.found || !duoLookup.eligible) && (
                    <svg className="w-4 h-4 text-red-500" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" /></svg>
                  )}
                </div>
              </div>
              {duoLookup && (
                <p className={`text-xs font-semibold ${duoLookup.found && duoLookup.eligible ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'}`}>
                  {duoLookup.found && duoLookup.eligible
                    ? `Compte trouvé : ${duoLookup.name} — l'invitation sera envoyée à la création`
                    : duoLookup.reason === 'self' ? 'Vous ne pouvez pas vous inviter vous-même'
                    : !duoLookup.found ? 'Aucun compte Disciplo trouvé avec cet email'
                    : 'Ce compte n\'a pas d\'abonnement Premium/Annuel'}
                </p>
              )}
            </div>

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={creating || !duoLookup?.eligible}
                className="flex-1 py-3 bg-gradient-to-r from-purple-500 to-purple-700 text-white font-black rounded-xl text-sm hover:shadow-lg hover:opacity-90 disabled:opacity-50 transition-all"
              >
                {creating ? 'Création...' : '+ Créer le coffre Duo'}
              </button>
              <button type="button" onClick={() => { setShowCreateForm(false); setNewVaultType(null); }} className="flex-1 py-2.5 border-2 border-gray-300 dark:border-gray-600 font-bold rounded-xl text-gray-700 dark:text-gray-300">
                Annuler
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Coffres solo */}
      {vaults.length === 0 && sharedVaults.length === 0 && !showCreateForm && (
        <div className="text-center py-16 text-gray-500">
          <p className="text-lg font-black mt-4">Aucun coffre créé</p>
          <p className="text-sm mt-2">Créez votre premier coffre pour commencer à épargner.</p>
        </div>
      )}

      {vaults.length > 0 && (
        <div>
          <h2 className="text-lg font-black text-gray-700 dark:text-gray-300 mb-3">Mes coffres</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {vaults.map(v => {
              const partnerSub = v.partner?.subscription;
              const partnerActive = partnerSub?.status === 'active' && (partnerSub.plan === 'premium' || partnerSub.plan === 'annuel');
              // Je suis propriétaire → je suis bloqué si j'ai plus d'abonnement premium (coffre duo)
              const selfBlocked = !!v.partner && !isPremium && !subscriptionActive;
              // Partenaire bloqué (sans abonnement) mais moi j'ai toujours le mien
              const partnerBlocked = !!v.partner && !partnerActive && !selfBlocked;
              return (
                <VaultCard key={v.id} vault={v} isShared={!!v.partner} isOwner={true} isPremium={isPremium}
                  selfBlocked={selfBlocked} partnerBlocked={partnerBlocked}
                  onDeposit={openDepositModal} onWithdraw={openWithdrawModal}
                  onInvite={setInviteVault} onLeave={handleLeave}
                  onPenaltySettings={v => { setPenaltyVault(v); setPenaltyInput(((v.penaltyAmount ?? 350) / 100).toFixed(2)); }}
                  pendingRequests={withdrawRequests.filter(r => r.vaultId === v.id && r.requester.id !== myUserId).length} />
              );
            })}
          </div>
        </div>
      )}

      {/* Coffres partagés */}
      {sharedVaults.length > 0 && (
        <div>
          <h2 className="text-lg font-black text-purple-700 dark:text-purple-400 mb-3 flex items-center gap-2">
            Coffres partagés (Duo)
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {sharedVaults.map(v => {
              const ownerSub = v.user?.subscription;
              const ownerActive = ownerSub?.status === 'active' && (ownerSub.plan === 'premium' || ownerSub.plan === 'annuel');
              // Je suis partenaire → je suis bloqué si mon abonnement est inactif
              const selfBlocked = !subscriptionActive || !isPremium;
              // Propriétaire bloqué mais moi j'ai toujours mon abonnement
              const ownerSubInactive = !!v.user && !ownerActive;
              const partnerBlocked = !selfBlocked && ownerSubInactive;
              return (
                <VaultCard key={v.id} vault={v} isShared={true} isOwner={false} isPremium={isPremium}
                  selfBlocked={selfBlocked} partnerBlocked={partnerBlocked}
                  onDeposit={openDepositModal} onWithdraw={openWithdrawModal}
                  onLeave={handleLeave}
                  pendingRequests={withdrawRequests.filter(r => r.vaultId === v.id && r.requester.id !== myUserId).length} />
              );
            })}
          </div>
        </div>
      )}

      {/* Modal Inviter */}
      {inviteVault && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={() => { if (!inviting) { setInviteVault(null); setInviteEmail(''); } }}>
          <div className="bg-white dark:bg-gray-800 rounded-t-2xl sm:rounded-2xl shadow-2xl w-full max-w-md p-5 md:p-6" onClick={e => e.stopPropagation()}>
            <h3 className="text-xl font-black text-gray-900 dark:text-white mb-1">Inviter un partenaire</h3>
            <p className="text-sm text-gray-500 mb-5">Coffre : <strong>{inviteVault.name}</strong> · Le partenaire pourra déposer et retirer.</p>
            <div className="mb-5">
              <label className="block text-sm font-semibold mb-1.5 text-gray-700 dark:text-gray-300">Email du partenaire</label>
              <input type="email" value={inviteEmail} onChange={e => setInviteEmail(e.target.value)} placeholder="email@exemple.com"
                className="w-full px-4 py-3 border-2 border-gray-200 dark:border-gray-600 rounded-xl dark:bg-gray-700 dark:text-white focus:outline-none focus:border-purple-500" />
              <p className="text-xs text-gray-400 mt-2">Le partenaire doit avoir un compte Disciplo. L'invitation apparaîtra dès sa prochaine connexion.</p>
            </div>
            <div className="flex gap-3">
              <button onClick={handleInvite} disabled={!inviteEmail || inviting} className="flex-1 py-2.5 bg-purple-600 text-white font-black rounded-xl hover:bg-purple-700 disabled:opacity-50">
                {inviting ? 'Envoi...' : "Envoyer l'invitation"}
              </button>
              <button onClick={() => { setInviteVault(null); setInviteEmail(''); }} className="flex-1 py-2.5 border-2 border-gray-300 dark:border-gray-600 font-bold rounded-xl text-gray-700 dark:text-gray-300">
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Pénalité */}
      {penaltyVault && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={() => { if (!penaltySaving) { setPenaltyVault(null); setPenaltyInput(''); } }}>
          <div className="bg-white dark:bg-gray-800 rounded-t-2xl sm:rounded-2xl shadow-2xl w-full max-w-md p-5 md:p-6" onClick={e => e.stopPropagation()}>
            <h3 className="text-xl font-black text-gray-900 dark:text-white mb-1">Réglages pénalité</h3>
            <p className="text-sm text-gray-500 mb-5">Coffre : <strong>{penaltyVault.name}</strong> · Montant prélevé lors d'un retrait anticipé.</p>
            <div className="mb-5">
              <label className="block text-sm font-semibold mb-1.5 text-gray-700 dark:text-gray-300">
                Montant de la pénalité (€)
                <span className="ml-2 text-xs text-gray-400 font-normal">Actuel : {((penaltyVault.penaltyAmount ?? 350) / 100).toFixed(2)}€</span>
              </label>
              <input
                type="number"
                min="1" max="500" step="0.01"
                value={penaltyInput}
                onChange={e => setPenaltyInput(e.target.value)}
                placeholder="ex: 3.50"
                className="w-full px-4 py-3 border-2 border-gray-200 dark:border-gray-600 rounded-xl dark:bg-gray-700 dark:text-white focus:outline-none focus:border-amber-500"
              />
              <p className="text-xs text-gray-400 mt-2">Entre 1€ et 500€. Ce montant sera prélevé si un retrait est effectué avant la date ou l'objectif.</p>
            </div>
            <div className="flex gap-3">
              <button onClick={handlePenaltySave} disabled={!penaltyInput || penaltySaving} className="flex-1 py-2.5 bg-amber-500 text-white font-black rounded-xl hover:bg-amber-600 disabled:opacity-50">
                {penaltySaving ? 'Sauvegarde...' : 'Enregistrer'}
              </button>
              <button onClick={() => { setPenaltyVault(null); setPenaltyInput(''); }} className="flex-1 py-2.5 border-2 border-gray-300 dark:border-gray-600 font-bold rounded-xl text-gray-700 dark:text-gray-300">
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Dépôt */}
      {depositVault && (
        <Elements stripe={getStripe()}>
          <DepositModalInner
            vault={depositVault}
            savedCards={savedCards}
            onClose={() => { setDepositVault(null); setSavedCards([]); }}
            onSuccess={() => { fetchAll(); setTimeout(() => { setDepositVault(null); setSavedCards([]); }, 2500); }}
          />
        </Elements>
      )}

      {/* Modal Retrait */}
      {withdrawVault && (
        <Elements stripe={getStripe()}>
          <WithdrawModalInner
            vault={withdrawVault}
            savedCards={withdrawSavedCards}
            onClose={() => { setWithdrawVault(null); setWithdrawSavedCards([]); }}
            onSuccess={() => { fetchAll(); setTimeout(() => { setWithdrawVault(null); setWithdrawSavedCards([]); }, 2500); }}
          />
        </Elements>
      )}
    </div>
  );
}
