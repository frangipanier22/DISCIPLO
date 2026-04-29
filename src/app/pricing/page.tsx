'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useI18n } from '@/providers/I18nProvider';
import LanguageSelector from '@/components/LanguageSelector';

const CheckIcon = ({ color = '#10B981' }: { color?: string }) => (
  <svg className="w-5 h-5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20" style={{ color }}>
    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
  </svg>
);

const XIcon = () => (
  <svg className="w-5 h-5 flex-shrink-0 text-gray-300" fill="currentColor" viewBox="0 0 20 20">
    <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
  </svg>
);

type Feature = { label: string; included: boolean; note?: string };

const proFeatures: Feature[] = [
  { label: 'Coffres d\'épargne illimités', included: true },
  { label: 'Coffre Fort personnel', included: true },
  { label: 'Dates de déverrouillage personnalisées', included: true },
  { label: 'Pénalité de retrait fixe (3,99 €)', included: true },
  { label: 'Statistiques & graphiques détaillés', included: true },
  { label: 'Simulateur d\'épargne', included: true },
  { label: 'Convertisseur de devises', included: true },
  { label: 'Messagerie directe entre membres', included: true },
  { label: 'Notifications en temps réel', included: true },
  { label: 'Pénalité personnalisable (dès 1 €)', included: false },
  { label: 'Coffres duo (partagés)', included: false },
  { label: 'Approbation mutuelle des retraits', included: false },
];

const premiumFeatures: Feature[] = [
  { label: 'Coffres d\'épargne illimités', included: true },
  { label: 'Coffre Fort personnel', included: true },
  { label: 'Dates de déverrouillage personnalisées', included: true },
  { label: 'Pénalité personnalisable (dès 1 €)', included: true },
  { label: 'Statistiques & graphiques détaillés', included: true },
  { label: 'Simulateur d\'épargne', included: true },
  { label: 'Convertisseur de devises', included: true },
  { label: 'Messagerie directe entre membres', included: true },
  { label: 'Notifications en temps réel', included: true },
  { label: 'Coffres duo (partagés)', included: true },
  { label: 'Approbation mutuelle des retraits', included: true },
  { label: 'Invitation de partenaire par e-mail', included: true },
];

const annuelFeatures: Feature[] = [
  { label: 'Coffres d\'épargne illimités', included: true },
  { label: 'Coffre Fort personnel', included: true },
  { label: 'Dates de déverrouillage personnalisées', included: true },
  { label: 'Pénalité personnalisable (dès 1 €)', included: true },
  { label: 'Statistiques & graphiques détaillés', included: true },
  { label: 'Simulateur d\'épargne', included: true },
  { label: 'Convertisseur de devises', included: true },
  { label: 'Messagerie directe entre membres', included: true },
  { label: 'Notifications en temps réel', included: true },
  { label: 'Coffres duo (partagés)', included: true },
  { label: 'Approbation mutuelle des retraits', included: true },
  { label: 'Invitation de partenaire par e-mail', included: true },
];

function FeatureList({ features, checkColor, xColor }: { features: Feature[]; checkColor?: string; xColor?: string }) {
  return (
    <div className="space-y-3 flex-1">
      {features.map((f, i) => (
        <div key={i} className="flex items-start gap-3">
          {f.included ? <CheckIcon color={checkColor} /> : <XIcon />}
          <span className={f.included ? 'text-sm' : 'text-sm opacity-40 line-through'}>
            {f.label}
            {f.note && <span className="ml-1 opacity-70 text-xs">({f.note})</span>}
          </span>
        </div>
      ))}
    </div>
  );
}

export default function PricingPage() {
  const { t } = useI18n();
  const router = useRouter();
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);

  const handleSubscribe = async (planId: string) => {
    setLoadingPlan(planId);
    try {
      const res = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planId }),
      });
      const data = await res.json();
      if (res.status === 401) { router.push('/login'); return; }
      if (data.checkoutUrl) window.location.href = data.checkoutUrl;
    } catch {
      setLoadingPlan(null);
    }
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="fixed top-0 w-full bg-white/80 backdrop-blur-md z-50 border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-10 h-10 bg-gradient-to-br from-gray-600 to-gray-700 rounded-xl flex items-center justify-center" style={{ boxShadow: '0 6px 14px rgba(0,0,0,0.4), inset 0 1px 2px rgba(255,255,255,0.15)' }}>
              <svg width="24" height="24" viewBox="0 0 100 100">
                <defs>
                  <linearGradient id="dGrad3" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#064E3B"/><stop offset="40%" stopColor="#10B981"/><stop offset="100%" stopColor="#86EFAC"/>
                  </linearGradient>
                  <linearGradient id="dSide3b" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#047857"/><stop offset="100%" stopColor="#064E3B"/>
                  </linearGradient>
                  <linearGradient id="dBevel3" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#86EFAC" stopOpacity="0.9"/><stop offset="100%" stopColor="#22C55E" stopOpacity="0"/>
                  </linearGradient>
                  <filter id="dShadow3"><feDropShadow dx="2" dy="5" stdDeviation="3" floodColor="#000" floodOpacity="0.6"/></filter>
                </defs>
                <g filter="url(#dShadow3)">
                  <path d="M26 90L26 96C26 97 27 98 28 98L56 98C78 98 94 80 94 56L94 52C94 28 78 10 56 10L28 10C27 10 26 11 26 12L26 18L36 12L56 12C76 12 90 28 90 52L90 56C90 78 76 94 56 94L36 94Z" fill="url(#dSide3b)"/>
                  <path d="M16 14C16 10 20 4 26 4L54 4C80 4 98 24 98 50C98 76 80 96 54 96L26 96C20 96 16 90 16 86ZM36 20L36 80L54 80C68 80 78 68 78 50C78 32 68 20 54 20Z" fill="url(#dGrad3)"/>
                  <path d="M16 14C16 10 20 4 26 4L54 4C80 4 98 24 98 50" stroke="url(#dBevel3)" strokeWidth="3" fill="none"/>
                </g>
              </svg>
            </div>
            <span className="font-bold text-xl text-[#1F2937]">Disciplo</span>
          </Link>
          <div className="flex items-center gap-3">
            <LanguageSelector dropUp={false} />
            <Link href="/" className="px-6 py-2 text-[#1F2937] font-semibold hover:bg-gray-100 rounded-lg transition">
              {t("Retour à l'accueil")}
            </Link>
          </div>
        </div>
      </header>

      <section className="pt-24 md:pt-32 pb-12 md:pb-24 px-4 md:px-6">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-10 md:mb-16">
            <h1 className="text-3xl md:text-5xl font-bold bg-gradient-to-r from-[#1F2937] to-[#10B981] bg-clip-text text-transparent mb-4">
              {t('Tarification')}
            </h1>
            <p className="text-base md:text-xl text-gray-500">Simple, transparent, et conçu pour chacun</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 md:gap-6 items-stretch">

            {/* Pro */}
            <div className="bg-white rounded-2xl p-6 md:p-8 shadow-xl border-2 border-gray-200 flex flex-col">
              <div className="mb-6">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Pro</p>
                <div className="flex items-end gap-1 mb-1">
                  <span className="text-4xl md:text-5xl font-black text-[#1F2937]">9,99€</span>
                  <span className="text-gray-400 text-base mb-1">/mois</span>
                </div>
                <p className="text-gray-400 text-sm">Idéal pour commencer</p>
              </div>

              <div className="border-t border-gray-100 pt-5 mb-6">
                <FeatureList features={proFeatures} checkColor="#10B981" />
              </div>

              <button
                onClick={() => handleSubscribe('pro')}
                disabled={loadingPlan === 'pro'}
                className="mt-auto w-full py-3.5 border-2 border-[#1F2937] text-[#1F2937] font-bold rounded-xl hover:bg-gray-50 transition text-base disabled:opacity-50"
              >
                {loadingPlan === 'pro' ? t('Redirection...') : t('Choisir Pro')}
              </button>
            </div>

            {/* Premium */}
            <div className="bg-gradient-to-br from-[#F59E0B] to-[#D97706] rounded-2xl p-6 md:p-8 shadow-2xl text-white relative overflow-hidden flex flex-col md:scale-105">
              <div className="absolute top-4 right-4 bg-white text-[#D97706] px-3 py-1 rounded-full text-xs font-black">
                Populaire
              </div>
              <div className="mb-6">
                <p className="text-xs font-bold text-white/70 uppercase tracking-widest mb-3">Premium</p>
                <div className="flex items-end gap-1 mb-1">
                  <span className="text-4xl md:text-5xl font-black">19,99€</span>
                  <span className="text-white/70 text-base mb-1">/mois</span>
                </div>
                <p className="text-white/70 text-sm">Toutes les fonctionnalités</p>
              </div>

              <div className="border-t border-white/20 pt-5 mb-6">
                <FeatureList features={premiumFeatures} checkColor="white" />
              </div>

              <button
                onClick={() => handleSubscribe('premium')}
                disabled={loadingPlan === 'premium'}
                className="mt-auto w-full py-3.5 bg-white text-[#D97706] font-bold rounded-xl hover:bg-gray-100 transition text-base shadow-lg disabled:opacity-50"
              >
                {loadingPlan === 'premium' ? t('Redirection...') : t('Choisir Premium')}
              </button>
            </div>

            {/* Annuel */}
            <div className="bg-gradient-to-br from-[#1F2937] to-[#10B981] rounded-2xl p-6 md:p-8 shadow-2xl text-white relative overflow-hidden flex flex-col">
              <div className="absolute top-4 right-4 bg-[#FCD34D] text-black px-3 py-1 rounded-full text-xs font-black">
                −30%
              </div>
              <div className="mb-6">
                <p className="text-xs font-bold text-white/70 uppercase tracking-widest mb-3">Annuel</p>
                <div className="flex items-end gap-1 mb-1">
                  <span className="text-4xl md:text-5xl font-black bg-gradient-to-r from-[#FCD34D] to-white bg-clip-text text-transparent">
                    80€
                  </span>
                  <span className="text-white/70 text-base mb-1">/an</span>
                </div>
                <p className="text-white/70 text-sm">soit 6,67€/mois · économisez 60€</p>
              </div>

              <div className="border-t border-white/20 pt-5 mb-6">
                <FeatureList features={annuelFeatures} checkColor="#FCD34D" />
              </div>

              <button
                onClick={() => handleSubscribe('annuel')}
                disabled={loadingPlan === 'annuel'}
                className="mt-auto w-full py-3.5 bg-gradient-to-r from-[#FCD34D] to-[#FBBF24] text-black font-bold rounded-xl hover:opacity-90 transition text-base shadow-lg disabled:opacity-50"
              >
                {loadingPlan === 'annuel' ? t('Redirection...') : t('Choisir Annuel')}
              </button>

              <p className="text-center text-white/50 mt-4 text-xs">{t('Annulation gratuite à tout moment')}</p>
            </div>
          </div>

          {/* FAQ */}
          <div className="mt-20">
            <h2 className="text-2xl md:text-3xl font-bold text-[#1F2937] text-center mb-10">{t('Questions fréquentes')}</h2>
            <div className="grid gap-5">
              {[
                {
                  q: 'Comment fonctionne la pénalité de retrait ?',
                  a: 'En Pro, une pénalité fixe de 3,99 € est déduite si vous retirez avant la date limite. En Premium et Annuel, vous choisissez vous-même le montant de la pénalité (à partir de 1 €).'
                },
                {
                  q: 'Qu\'est-ce qu\'un coffre duo ?',
                  a: 'Un coffre duo permet à deux membres (Premium ou Annuel) d\'épargner ensemble. Chaque retrait doit être approuvé par les deux partenaires, renforçant la discipline mutuelle.'
                },
                {
                  q: 'Puis-je avoir plusieurs coffres ?',
                  a: 'Oui, tous les abonnements donnent accès à un nombre illimité de coffres. Chaque coffre a son propre objectif, sa propre date limite et sa propre pénalité.'
                },
                {
                  q: 'Puis-je annuler mon abonnement ?',
                  a: 'Oui, à tout moment sans frais. Vos coffres restent accessibles jusqu\'à la fin de la période en cours.'
                },
                {
                  q: 'Mes données sont-elles sécurisées ?',
                  a: 'Vos données sont chiffrées et hébergées de façon sécurisée. Nous n\'avons jamais accès à vos fonds — Disciplo est un outil de discipline, pas un compte bancaire.'
                },
              ].map((faq, i) => (
                <div key={i} className="bg-gray-50 rounded-xl p-5 border border-gray-200">
                  <h3 className="font-bold text-[#1F2937] mb-2">{faq.q}</h3>
                  <p className="text-gray-500 text-sm leading-relaxed">{faq.a}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <footer className="bg-[#0F172A] text-white py-10">
        <div className="max-w-7xl mx-auto px-6 text-center text-gray-500 text-sm">
          &copy; 2025 Disciplo. Tous droits réservés.
        </div>
      </footer>
    </div>
  );
}
