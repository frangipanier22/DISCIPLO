'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function PricingPage() {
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
      if (res.status === 401) {
        router.push('/login');
        return;
      }
      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
      }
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
              <svg width="24" height="24" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <linearGradient id="dGrad3" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#064E3B"/>
                    <stop offset="40%" stopColor="#10B981"/>
                    <stop offset="100%" stopColor="#86EFAC"/>
                  </linearGradient>
                  <linearGradient id="dSide3" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#065F46"/>
                    <stop offset="100%" stopColor="#022C22"/>
                  </linearGradient>
                  <linearGradient id="dSide3b" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#047857"/>
                    <stop offset="100%" stopColor="#064E3B"/>
                  </linearGradient>
                  <linearGradient id="dBevel3" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#86EFAC" stopOpacity="0.9"/>
                    <stop offset="100%" stopColor="#22C55E" stopOpacity="0"/>
                  </linearGradient>
                  <filter id="dShadow3"><feDropShadow dx="2" dy="5" stdDeviation="3" floodColor="#000" floodOpacity="0.6"/></filter>
                </defs>
                <g filter="url(#dShadow3)">
                  <path d="M32 96 L32 100 C32 101 33 102 34 102 L56 102 C80 102 98 84 98 58 L98 54 C98 30 80 10 56 10 L34 10 C33 10 32 11 32 12 L32 18 L40 12 L56 12 C78 12 94 28 94 52 L94 58 C94 80 78 98 56 98 L40 98 Z" fill="url(#dSide3)"/>
                  <path d="M26 90 L26 96 C26 97 27 98 28 98 L56 98 C78 98 94 80 94 56 L94 52 C94 28 78 10 56 10 L28 10 C27 10 26 11 26 12 L26 18 L36 12 L56 12 C76 12 90 28 90 52 L90 56 C90 78 76 94 56 94 L36 94 Z" fill="url(#dSide3b)"/>
                  <path d="M16 14 C16 10 20 4 26 4 L54 4 C80 4 98 24 98 50 C98 76 80 96 54 96 L26 96 C20 96 16 90 16 86 Z M36 20 L36 80 L54 80 C68 80 78 68 78 50 C78 32 68 20 54 20 Z" fill="url(#dGrad3)"/>
                  <path d="M16 14 C16 10 20 4 26 4 L54 4 C80 4 98 24 98 50" stroke="url(#dBevel3)" strokeWidth="3" fill="none"/>
                  <path d="M36 20 L54 20 C68 20 78 32 78 50" stroke="rgba(0,0,0,0.2)" strokeWidth="1.5" fill="none"/>
                </g>
              </svg>
            </div>
            <span className="font-bold text-xl text-[#1F2937]">Disciplo</span>
          </Link>

          <Link href="/" className="px-6 py-2 text-[#1F2937] font-semibold hover:bg-gray-100 rounded-lg transition">
            Retour à l'accueil
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <section className="pt-24 md:pt-32 pb-12 md:pb-24 px-4 md:px-6">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-8 md:mb-16">
            <h1 className="text-3xl md:text-5xl lg:text-6xl font-bold bg-gradient-to-r from-[#1F2937] to-[#10B981] bg-clip-text text-transparent mb-4">Tarification</h1>
            <p className="text-base md:text-xl text-gray-600">Simple, transparent, et conçu pour chacun</p>
          </div>

          {/* Pricing Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 md:gap-6">
            {/* Plan Pro */}
            <div className="bg-white rounded-2xl p-6 md:p-10 shadow-xl border-2 border-gray-200 flex flex-col">
              <div className="text-center mb-6 md:mb-10">
                <p className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-3 md:mb-4">Pro</p>
                <div className="text-4xl md:text-6xl font-black text-[#1F2937] mb-2">9,99€</div>
                <p className="text-gray-500 text-base md:text-lg">/mois</p>
              </div>

              <div className="space-y-4 mb-10 flex-1">
                {[
                  'Coffres d\'épargne illimités',
                  'Coffre Fort personnel',
                  'Dates limite personnalisées',
                  'Pénalité de 3,99€ pour retrait anticipé',
                  'Statistiques et graphiques détaillés'
                ].map((feature, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <svg className="w-5 h-5 text-[#10B981] flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    <span className="text-gray-700">{feature}</span>
                  </div>
                ))}
              </div>

              <button
                onClick={() => handleSubscribe('pro')}
                disabled={loadingPlan === 'pro'}
                className="block w-full text-center px-8 py-4 border-2 border-[#1F2937] text-[#1F2937] font-bold rounded-lg hover:bg-gray-50 transition text-lg disabled:opacity-50"
              >
                {loadingPlan === 'pro' ? 'Redirection...' : 'Choisir Pro'}
              </button>
            </div>

            {/* Plan Premium */}
            <div className="bg-gradient-to-br from-[#F59E0B] to-[#D97706] rounded-2xl p-6 md:p-10 shadow-2xl text-white relative overflow-hidden flex flex-col md:transform md:scale-105">
              <div className="absolute top-4 right-4 bg-white text-[#D97706] px-3 md:px-4 py-1 rounded-full text-xs md:text-sm font-black">
                Populaire
              </div>
              <div className="text-center mb-6 md:mb-10">
                <p className="text-sm font-bold text-white/80 uppercase tracking-wider mb-3 md:mb-4">Premium</p>
                <div className="text-4xl md:text-6xl font-black mb-2">19,99€</div>
                <p className="text-white/80 text-base md:text-lg">/mois</p>
              </div>

              <div className="space-y-4 mb-10 flex-1">
                {[
                  'Coffres d\'épargne illimités',
                  'Coffre Fort personnel',
                  'Dates limite personnalisées',
                  'Pénalité personnalisable (à partir de 1€)',
                  'Convertisseur de devises',
                  'Statistiques et graphiques détaillés',
                  'Coffres partagés (duo)'
                ].map((feature, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <svg className="w-5 h-5 text-white flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    <span className="text-lg">{feature}</span>
                  </div>
                ))}
              </div>

              <button
                onClick={() => handleSubscribe('premium')}
                disabled={loadingPlan === 'premium'}
                className="block w-full text-center px-8 py-4 bg-white text-[#D97706] font-bold rounded-lg hover:bg-gray-100 transition text-lg shadow-lg disabled:opacity-50"
              >
                {loadingPlan === 'premium' ? 'Redirection...' : 'Choisir Premium'}
              </button>
            </div>

            {/* Plan Annuel */}
            <div className="bg-gradient-to-br from-[#1F2937] to-[#10B981] rounded-2xl p-6 md:p-10 shadow-2xl text-white relative overflow-hidden flex flex-col">
              <div className="absolute top-4 right-4 bg-[#FCD34D] text-black px-3 md:px-4 py-1 rounded-full text-xs md:text-sm font-black">
                -30%
              </div>
              <div className="text-center mb-6 md:mb-10">
                <p className="text-sm font-bold text-white/80 uppercase tracking-wider mb-3 md:mb-4">Annuel</p>
                <div className="text-4xl md:text-6xl font-black bg-gradient-to-r from-[#FCD34D] to-white bg-clip-text text-transparent mb-2">80,00€</div>
                <p className="text-white/80 text-base md:text-lg">/an</p>
                <p className="text-white/60 mt-2">soit 6,67€/mois</p>
              </div>

              <div className="space-y-4 mb-10 flex-1">
                {[
                  'Coffres d\'épargne illimités',
                  'Coffre Fort personnel',
                  'Dates limite personnalisées',
                  'Pénalité personnalisable (à partir de 1€)',
                  'Convertisseur de devises',
                  'Statistiques et graphiques détaillés',
                  'Coffres partagés (duo)'
                ].map((feature, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <svg className="w-5 h-5 text-[#FCD34D] flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    <span className="text-lg">{feature}</span>
                  </div>
                ))}
              </div>

              <button
                onClick={() => handleSubscribe('annuel')}
                disabled={loadingPlan === 'annuel'}
                className="block w-full text-center px-8 py-4 bg-gradient-to-r from-[#FCD34D] to-[#FBBF24] text-black font-bold rounded-lg hover:shadow-lg transition text-lg shadow-lg disabled:opacity-50"
              >
                {loadingPlan === 'annuel' ? 'Redirection...' : 'Choisir Annuel'}
              </button>

              <p className="text-center text-white/60 mt-6 text-sm">
                Annulation gratuite à tout moment
              </p>
            </div>
          </div>

          {/* FAQ Section */}
          <div className="mt-20">
            <h2 className="text-3xl font-bold text-[#1F2937] text-center mb-12">Questions fréquentes</h2>

            <div className="grid gap-8">
              {[
                {
                  question: 'Comment fonctionne la pénalité de retrait ?',
                  answer: 'Si vous souhaitez retirer votre argent avant la date limite que vous avez définie, une pénalité à partir de 1€ (personnalisable) sera déduite de votre coffre. Cette pénalité renforce votre engagement envers vos objectifs financiers.'
                },
                {
                  question: 'Puis-je avoir plusieurs coffres ?',
                  answer: 'Oui ! Un abonnement vous permet de créer autant de coffres que vous le souhaitez. Chaque coffre peut avoir son propre objectif et sa propre date limite.'
                },
                {
                  question: 'Puis-je annuler mon abonnement ?',
                  answer: 'Bien sûr ! Vous pouvez annuler votre abonnement à tout moment sans frais supplémentaires. Tous vos coffres resteront accessibles jusqu\'à la fin du mois.'
                },
                {
                  question: 'Mes données sont-elles sécurisées ?',
                  answer: 'Oui, vos données sont chiffrées et stockées de manière sécurisée. Nous utilisons les standards de sécurité les plus élevés de l\'industrie.'
                }
              ].map((faq, i) => (
                <div key={i} className="bg-gray-50 rounded-xl p-6 border border-gray-200">
                  <h3 className="text-lg font-bold text-[#1F2937] mb-3">{faq.question}</h3>
                  <p className="text-gray-600">{faq.answer}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#0F172A] text-white py-12">
        <div className="max-w-7xl mx-auto px-6 text-center text-gray-400 text-sm">
          <p>&copy; 2024 Disciplo. Tous droits réservés.</p>
        </div>
      </footer>
    </div>
  );
}
