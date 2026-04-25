'use client';

import Link from 'next/link';
import { useState } from 'react';

export default function LandingPage() {
  const [showModal, setShowModal] = useState(false);
  const [activeTab, setActiveTab] = useState<'features' | 'how' | null>(null);

  return (
    <div className="min-h-screen bg-[#FAF8F4]">
      {/* Navbar */}
      <nav className="fixed top-0 w-full bg-[#FAF8F4]/80 backdrop-blur-md z-50 border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 md:px-6 py-3 md:py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-gradient-to-br from-gray-600 to-gray-700 rounded-xl flex items-center justify-center" style={{ boxShadow: '0 6px 14px rgba(0,0,0,0.4), inset 0 1px 2px rgba(255,255,255,0.15)' }}>
              <svg width="24" height="24" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <linearGradient id="dGrad1" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#064E3B"/>
                    <stop offset="40%" stopColor="#10B981"/>
                    <stop offset="100%" stopColor="#86EFAC"/>
                  </linearGradient>
                  <linearGradient id="dSide1" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#065F46"/>
                    <stop offset="100%" stopColor="#022C22"/>
                  </linearGradient>
                  <linearGradient id="dSide1b" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#047857"/>
                    <stop offset="100%" stopColor="#064E3B"/>
                  </linearGradient>
                  <linearGradient id="dBevel1" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#86EFAC" stopOpacity="0.9"/>
                    <stop offset="100%" stopColor="#22C55E" stopOpacity="0"/>
                  </linearGradient>
                  <filter id="dShadow1"><feDropShadow dx="2" dy="5" stdDeviation="3" floodColor="#000" floodOpacity="0.6"/></filter>
                </defs>
                <g filter="url(#dShadow1)">
                  <path d="M32 96 L32 100 C32 101 33 102 34 102 L56 102 C80 102 98 84 98 58 L98 54 C98 30 80 10 56 10 L34 10 C33 10 32 11 32 12 L32 18 L40 12 L56 12 C78 12 94 28 94 52 L94 58 C94 80 78 98 56 98 L40 98 Z" fill="url(#dSide1)"/>
                  <path d="M26 90 L26 96 C26 97 27 98 28 98 L56 98 C78 98 94 80 94 56 L94 52 C94 28 78 10 56 10 L28 10 C27 10 26 11 26 12 L26 18 L36 12 L56 12 C76 12 90 28 90 52 L90 56 C90 78 76 94 56 94 L36 94 Z" fill="url(#dSide1b)"/>
                  <path d="M16 14 C16 10 20 4 26 4 L54 4 C80 4 98 24 98 50 C98 76 80 96 54 96 L26 96 C20 96 16 90 16 86 Z M36 20 L36 80 L54 80 C68 80 78 68 78 50 C78 32 68 20 54 20 Z" fill="url(#dGrad1)"/>
                  <path d="M16 14 C16 10 20 4 26 4 L54 4 C80 4 98 24 98 50" stroke="url(#dBevel1)" strokeWidth="3" fill="none"/>
                  <path d="M36 20 L54 20 C68 20 78 32 78 50" stroke="rgba(0,0,0,0.2)" strokeWidth="1.5" fill="none"/>
                </g>
              </svg>
            </div>
            <span className="font-bold text-xl text-[#1F2937]">Disciplo</span>
          </div>

          <div className="hidden md:flex gap-8">
            <button onClick={() => setActiveTab('features')} className="text-gray-700 hover:text-[#10B981] transition font-semibold flex flex-col items-center gap-1">
              Fonctionnalités
              <svg className="w-4 h-4 text-[#10B981]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" /></svg>
            </button>
            <button onClick={() => setActiveTab('how')} className="text-gray-700 hover:text-[#10B981] transition font-semibold flex flex-col items-center gap-1">
              Comment ça marche
              <svg className="w-4 h-4 text-[#10B981]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" /></svg>
            </button>
            <Link href="/pricing" className="text-gray-700 hover:text-[#10B981] transition font-semibold flex items-center gap-2">
              Tarifs
              <svg className="w-4 h-4 text-[#10B981]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
            </Link>
          </div>

          <div className="flex gap-2 md:gap-3">
            <Link href="/login" className="px-3 py-1.5 md:px-6 md:py-2 text-sm md:text-base text-[#1F2937] font-semibold hover:bg-gray-100 rounded-lg transition">
              Connexion
            </Link>
            <Link href="/register" className="px-3 py-1.5 md:px-6 md:py-2 text-sm md:text-base bg-[#FCD34D] text-black font-semibold rounded-lg hover:bg-[#FBBF24] transition shadow-lg">
              S'inscrire
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-24 md:pt-32 pb-10 md:pb-16 px-4 md:px-6">
        <div className="max-w-7xl mx-auto grid md:grid-cols-2 gap-8 md:gap-12 items-center">
          <div>
            <h1 className="font-black bg-gradient-to-r from-[#1F2937] via-[#10B981] to-[#FCD34D] bg-clip-text text-transparent mb-4 md:mb-6 leading-tight pr-2 md:pr-4" style={{ fontSize: 'clamp(2.2rem, 9vw, 6.5rem)', textShadow: '0 2px 4px rgba(16, 185, 129, 0.3), 0 4px 8px rgba(16, 185, 129, 0.25), 0 8px 16px rgba(31, 41, 55, 0.25)', animation: 'scaleUp 0.8s ease-out', fontFamily: 'inherit', fontWeight: 900, letterSpacing: 'inherit' }}>
              Épargne verrouillée, richesse garantie
            </h1>
            <p className="text-base md:text-xl text-gray-600 mb-6 md:mb-8">
              Créez des coffres virtuels et atteignez vos objectifs financiers avec discipline. Zéro retrait anticipé, 100% dédication.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 md:gap-4">
              <button
                onClick={() => setShowModal(true)}
                className="px-6 md:px-8 py-3 md:py-4 bg-gradient-to-r from-[#10B981] to-[#FCD34D] text-black font-bold rounded-xl hover:shadow-2xl transition shadow-lg text-sm md:text-base"
              >
                Ouvrir mon coffre à 9,99€/mois
              </button>
              <Link href="#how" onClick={(e) => { e.preventDefault(); setActiveTab('how'); }} className="px-6 md:px-8 py-3 md:py-4 border-2 border-[#10B981] text-[#10B981] font-bold rounded-xl hover:bg-[#10B981]/5 transition text-sm md:text-base text-center">
                En savoir plus
              </Link>
            </div>
          </div>
          
          <div className="hidden md:block">
            <div className="bg-white rounded-2xl p-8 border border-gray-100" style={{ boxShadow: '0 60px 80px rgba(16, 185, 129, 0.45), 0 30px 50px rgba(16, 185, 129, 0.35), 0 10px 20px rgba(31, 41, 55, 0.3)' }}>
              <div className="space-y-6">
                <div className="flex justify-between items-center pb-4 border-b">
                  <h3 className="font-semibold text-[#1F2937]">Mes Coffres Disciplo</h3>
                  <span className="text-sm bg-[#FCD34D]/20 text-[#1F2937] px-3 py-1 rounded-full font-semibold">2 actifs</span>
                </div>
                
                {[
                  { name: 'Vacances', current: 2400, goal: 4000, unlockDate: '15 Juin 2026', status: 'En cours' },
                  { name: 'Nouvel iPhone', current: 540, goal: 1000, unlockDate: '30 Juillet 2026', status: 'En cours' }
                ].map((coffre, i) => {
                  const percentage = Math.round((coffre.current / coffre.goal) * 100);
                  const isCompleted = coffre.current === coffre.goal;
                  return (
                    <div key={i} className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-6 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex-1 -mt-2">
                          <p className="text-xs font-bold text-[#10B981] uppercase tracking-wider">Disciplo</p>
                          <h4 className="text-2xl font-black text-gray-900 dark:text-white mt-2">{coffre.name}</h4>
                        </div>
                        <div>
                          <span className={`inline-block px-3 py-1 rounded-full font-black text-xs ${isCompleted ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>
                            {isCompleted ? 'Complété' : 'En cours'}
                          </span>
                        </div>
                      </div>

                      <div className="mb-4">
                        <div className="flex justify-between mb-2">
                          <span className="text-sm font-bold text-gray-700 dark:text-gray-300">{coffre.current}€ / {coffre.goal}€</span>
                          <span className="px-3 py-1 bg-[#10B981]/20 dark:bg-[#10B981]/30 text-[#10B981] font-black text-sm rounded-full">{percentage}%</span>
                        </div>
                        <div className="w-full bg-gray-300 dark:bg-gray-700 rounded-full h-3 overflow-hidden shadow-lg">
                          <div
                            className="bg-gradient-to-r from-[#10B981] via-emerald-400 to-[#FCD34D] h-full rounded-full shadow-intense dark:shadow-intense-dark transition-all duration-500"
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </div>

                      <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 mb-4 p-2 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                        <span>Déverrouillé: {coffre.unlockDate}</span>
                      </div>

                      <div className="flex gap-2">
                        <button className="flex-1 px-3 py-2 bg-gradient-to-r from-[#10B981] to-[#06D6A0] text-white font-bold rounded-lg text-sm hover:shadow-lg transition-all transform hover:scale-105">
                          Dépôt
                        </button>
                        <button className="flex-1 px-3 py-2 bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white font-bold rounded-lg text-sm hover:bg-gray-200 dark:hover:bg-gray-600 transition-all transform hover:scale-105">
                          Retrait
                        </button>
                      </div>
                    </div>
                  );
                })}
                
                <div className="pt-4 border-t">
                  <p className="text-sm text-gray-600">
                    <span className="font-bold text-[#1F2937]">Total épargné : 2 940€</span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Tabs Content - Appears only when activeTab is set */}
      {activeTab && (
        <section className="py-12 md:py-24 px-4 md:px-6 bg-white border-b border-gray-200">
          <div className="max-w-7xl mx-auto">
            {/* Close button */}
            <div className="flex justify-between items-center mb-12">
              <div />
              <button
                onClick={() => setActiveTab(null)}
                className="text-3xl text-gray-400 hover:text-[#10B981] transition"
              >
                ✕
              </button>
            </div>

            {/* Comment ça marche */}
            {activeTab === 'how' && (
              <div>
                <h2 className="text-2xl md:text-4xl font-bold bg-gradient-to-r from-[#1F2937] to-[#10B981] bg-clip-text text-transparent text-center mb-4">Comment ça marche</h2>
                <p className="text-center text-gray-600 mb-8 md:mb-16 max-w-2xl mx-auto">
                  Trois étapes simples pour reprendre le contrôle de votre épargne
                </p>

                <div className="grid md:grid-cols-3 gap-6 md:gap-8">
                  {[
                    { step: 1, title: 'Créer un coffre', desc: 'Définissez votre objectif d\'épargne et fixez une date limite.' },
                    { step: 2, title: 'Épargner progressivement', desc: 'Versez des montants réguliers. Votre coffre accumule l\'argent.' },
                    { step: 3, title: 'Atteindre votre objectif', desc: 'À la date limite, accédez à votre épargne ou renouvelez le défi.' }
                  ].map((item) => (
                    <div key={item.step} className="relative">
                      <div className="text-center">
                        <div className="w-14 h-14 bg-gradient-to-br from-[#10B981] to-[#FCD34D] text-black rounded-full flex items-center justify-center mx-auto mb-4 font-bold text-xl shadow-lg">
                          {item.step}
                        </div>
                        <h3 className="text-xl font-bold text-[#1F2937] mb-3">{item.title}</h3>
                        <p className="text-gray-600">{item.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Fonctionnalités */}
            {activeTab === 'features' && (
              <div>
                <h2 className="text-2xl md:text-4xl font-bold bg-gradient-to-r from-[#1F2937] to-[#10B981] bg-clip-text text-transparent text-center mb-8 md:mb-16">Pourquoi Disciplo</h2>

                <div className="grid md:grid-cols-3 gap-6 md:gap-8">
                  {[
                    { title: 'Coffres illimités', desc: 'Créez autant de coffres que vous le souhaitez pour vos différents objectifs.' },
                    { title: 'Pénalité dissuasive', desc: 'Retrait anticipé ? Pénalité personnalisable pour renforcer votre discipline.' },
                    { title: 'Statistiques détaillées', desc: 'Suivez votre progression avec des graphiques et rapports mois par mois.' },
                    { title: 'Sécurité garantie', desc: 'Vos données sont cryptées et stockées de manière sécurisée.' },
                    { title: 'Tarif transparent', desc: 'Aucun frais caché. Juste 9,99€/mois pour accéder à toutes les fonctionnalités.' }
                  ].map((feature, i) => (
                    <div key={i} className="p-8 bg-white rounded-xl border border-gray-100 hover:border-[#10B981] transition hover:shadow-lg">
                      <h3 className="text-xl font-bold text-[#1F2937] mb-3">{feature.title}</h3>
                      <p className="text-gray-600">{feature.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Témoignages */}
      <section className="py-12 md:py-24 px-4 md:px-6 bg-white">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-2xl md:text-4xl font-bold bg-gradient-to-r from-[#1F2937] to-[#10B981] bg-clip-text text-transparent text-center mb-8 md:mb-16">Ils nous font confiance</h2>

          <div className="grid md:grid-cols-3 gap-6 md:gap-8">
            {[
              { name: 'Antoine B.', date: 'Depuis le 15 février 2024', quote: 'J\'ai toujours dépensé mon argent sans vraiment épargner. Avec Disciplo, j\'ai finalement pu mettre 3500€ de côté en 6 mois pour mon mon voyage.', initials: 'AB', bgColor: 'bg-rose-500' },
              { name: 'Valérie M.', date: 'Depuis le 22 janvier 2026', quote: 'Honnête, c\'était pas facile de tenir mes engagements. La pénalité de 3,99€ c\'est justement ce qui me pousse à pas cracker. Ça fonctionne vraiment.', initials: 'VM', bgColor: 'bg-yellow-400' },
              { name: 'Lucas D.', date: 'Depuis le 8 mars 2026', quote: 'Mon compte courant était trop accessible. Là avec les coffres verrouillés, j\'ai enfin mes économies d\'urgence en sécurité. Exactement ce qu\'il me fallait.', initials: 'LD', bgColor: 'bg-blue-500' }
            ].map((testimonial, i) => (
              <div key={i} className="p-5 md:p-8 bg-gray-50 rounded-xl border border-gray-200 hover:shadow-lg transition" style={{ boxShadow: '0 25px 40px rgba(16, 185, 129, 0.3)' }}>
                <div className="flex items-start gap-4 mb-6">
                  <div className={`${testimonial.bgColor} w-14 h-14 rounded-full flex items-center justify-center text-white font-bold text-lg flex-shrink-0 shadow-lg`}>
                    {testimonial.initials}
                  </div>
                  <div>
                    <p className="font-bold text-[#1F2937]">{testimonial.name}</p>
                    <p className="text-sm text-gray-500">{testimonial.date}</p>
                  </div>
                </div>
                <p className="text-gray-700 italic">\"{testimonial.quote}\"</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Final */}
      <section className="py-12 md:py-24 px-4 md:px-6 bg-white">

        {/* Section Abonnements */}
        <div className="max-w-6xl mx-auto mb-12 md:mb-24">
          <h2 className="text-2xl md:text-4xl font-bold bg-gradient-to-r from-[#1F2937] to-[#10B981] bg-clip-text text-transparent text-center mb-4">Nos abonnements</h2>
          <p className="text-center text-gray-600 mb-8 md:mb-14 text-base md:text-lg">Choisissez le plan qui vous correspond</p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 md:gap-6">
            {/* Pro */}
            <div className="bg-white rounded-2xl p-6 md:p-8 shadow-xl border-2 border-gray-200 flex flex-col">
              <div className="text-center mb-6">
                <p className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-3">Pro</p>
                <div className="text-5xl font-black text-[#1F2937]">9,99€</div>
                <p className="text-gray-500">/mois</p>
              </div>
              <div className="space-y-2.5 mb-8 flex-1">
                {[
                  { label: 'Coffres d\'épargne illimités', ok: true },
                  { label: 'Coffre Fort personnel', ok: true },
                  { label: 'Dates limite personnalisées', ok: true },
                  { label: 'Pénalité retrait fixe à 3,99€', ok: true },
                  { label: 'Statistiques et graphiques', ok: true },
                  { label: 'Rappels par email', ok: true },
                  { label: 'Pénalité personnalisable', ok: false },
                  { label: 'Convertisseur de devises', ok: false },
                  { label: 'Coffres partagés (duo)', ok: false },
                  { label: 'Messagerie & messages vocaux', ok: false },
                ].map((f, i) => (
                  <div key={i} className="flex items-center gap-2">
                    {f.ok ? (
                      <svg className="w-4 h-4 text-[#10B981] flex-shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                    ) : (
                      <svg className="w-4 h-4 text-gray-300 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                    )}
                    <span className={f.ok ? 'text-gray-700 text-sm' : 'text-gray-400 text-sm line-through'}>{f.label}</span>
                  </div>
                ))}
              </div>
              <Link href="/register" className="block w-full text-center py-3 border-2 border-[#1F2937] text-[#1F2937] font-bold rounded-lg hover:bg-gray-50 transition">
                Choisir Pro
              </Link>
            </div>

            {/* Premium */}
            <div className="bg-gradient-to-br from-[#F59E0B] to-[#D97706] rounded-2xl p-6 md:p-8 shadow-2xl text-white relative flex flex-col md:transform md:scale-105">
              <div className="absolute top-4 right-4 bg-white text-[#D97706] px-3 py-1 rounded-full text-xs font-black">Populaire</div>
              <div className="text-center mb-6">
                <p className="text-sm font-bold text-white/80 uppercase tracking-wider mb-3">Premium</p>
                <div className="text-5xl font-black">19,99€</div>
                <p className="text-white/80">/mois</p>
              </div>
              <div className="space-y-2.5 mb-8 flex-1">
                {[
                  { label: 'Coffres d\'épargne illimités', ok: true },
                  { label: 'Coffre Fort personnel', ok: true },
                  { label: 'Dates limite personnalisées', ok: true },
                  { label: 'Pénalité personnalisable (dès 1€)', ok: true },
                  { label: 'Statistiques et graphiques', ok: true },
                  { label: 'Rappels par email', ok: true },
                  { label: 'Convertisseur de devises', ok: true },
                  { label: 'Coffres partagés (duo)', ok: true },
                  { label: 'Messagerie & messages vocaux', ok: true },
                  { label: 'Indicateur de frappe en direct', ok: true },
                ].map((f, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <svg className="w-4 h-4 text-white flex-shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                    <span className="text-sm">{f.label}</span>
                  </div>
                ))}
              </div>
              <Link href="/register" className="block w-full text-center py-3 bg-white text-[#D97706] font-bold rounded-lg hover:bg-gray-100 transition shadow-lg">
                Choisir Premium
              </Link>
            </div>

            {/* Annuel */}
            <div className="bg-gradient-to-br from-[#1F2937] to-[#10B981] rounded-2xl p-6 md:p-8 shadow-2xl text-white relative flex flex-col">
              <div className="absolute top-4 right-4 bg-[#FCD34D] text-black px-3 py-1 rounded-full text-xs font-black">-30%</div>
              <div className="text-center mb-6">
                <p className="text-sm font-bold text-white/80 uppercase tracking-wider mb-3">Annuel</p>
                <div className="text-5xl font-black bg-gradient-to-r from-[#FCD34D] to-white bg-clip-text text-transparent">80,00€</div>
                <p className="text-white/80">/an</p>
                <p className="text-white/60 text-sm mt-1">soit 6,67€/mois</p>
              </div>
              <div className="space-y-2.5 mb-8 flex-1">
                {[
                  { label: 'Tout ce qui est inclus dans Premium', ok: true, bold: true },
                  { label: 'Coffres d\'épargne illimités', ok: true },
                  { label: 'Pénalité personnalisable (dès 1€)', ok: true },
                  { label: 'Convertisseur de devises', ok: true },
                  { label: 'Coffres partagés (duo)', ok: true },
                  { label: 'Messagerie & messages vocaux', ok: true },
                  { label: 'Indicateur de frappe en direct', ok: true },
                  { label: 'Statistiques et graphiques', ok: true },
                  { label: 'Rappels par email', ok: true },
                  { label: 'Économisez 30% vs mensuel', ok: true, bold: true },
                ].map((f, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <svg className="w-4 h-4 text-[#FCD34D] flex-shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                    <span className={`text-sm ${f.bold ? 'font-bold text-[#FCD34D]' : ''}`}>{f.label}</span>
                  </div>
                ))}
              </div>
              <Link href="/register" className="block w-full text-center py-3 bg-gradient-to-r from-[#FCD34D] to-[#FBBF24] text-black font-bold rounded-lg hover:shadow-lg transition shadow-lg">
                Choisir Annuel
              </Link>
            </div>
          </div>
        </div>

        {/* CTA text */}
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-2xl md:text-4xl font-bold bg-gradient-to-r from-[#1F2937] to-[#10B981] bg-clip-text text-transparent mb-4 md:mb-6">
            Prêt à épargner avec discipline ?
          </h2>
          <p className="text-base md:text-xl text-gray-600 mb-6 md:mb-10">
            Rejoignez des milliers d'utilisateurs qui atteignent leurs objectifs financiers.
          </p>
          <Link
            href="/register"
            className="inline-block px-10 py-4 bg-gradient-to-r from-[#10B981] to-[#FCD34D] text-black font-bold rounded-lg hover:shadow-xl transition shadow-lg"
          >
            Créer mon compte gratuitement
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#0F172A] text-white py-10 md:py-12">
        <div className="max-w-7xl mx-auto px-4 md:px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-8 mb-8 md:mb-12">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 bg-gradient-to-br from-gray-600 to-gray-700 rounded-xl flex items-center justify-center" style={{ boxShadow: '0 6px 14px rgba(0,0,0,0.4), inset 0 1px 2px rgba(255,255,255,0.15)' }}>
                  <svg width="20" height="20" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                    <defs>
                      <linearGradient id="dGradF" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#064E3B"/>
                        <stop offset="40%" stopColor="#10B981"/>
                        <stop offset="100%" stopColor="#86EFAC"/>
                      </linearGradient>
                      <linearGradient id="dSideF" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#065F46"/>
                        <stop offset="100%" stopColor="#022C22"/>
                      </linearGradient>
                      <linearGradient id="dSideFb" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#047857"/>
                        <stop offset="100%" stopColor="#064E3B"/>
                      </linearGradient>
                      <linearGradient id="dBevelF" x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stopColor="#86EFAC" stopOpacity="0.9"/>
                        <stop offset="100%" stopColor="#22C55E" stopOpacity="0"/>
                      </linearGradient>
                      <filter id="dShadowF"><feDropShadow dx="2" dy="5" stdDeviation="3" floodColor="#000" floodOpacity="0.6"/></filter>
                    </defs>
                    <g filter="url(#dShadowF)">
                      <path d="M32 96 L32 100 C32 101 33 102 34 102 L56 102 C80 102 98 84 98 58 L98 54 C98 30 80 10 56 10 L34 10 C33 10 32 11 32 12 L32 18 L40 12 L56 12 C78 12 94 28 94 52 L94 58 C94 80 78 98 56 98 L40 98 Z" fill="url(#dSideF)"/>
                      <path d="M26 90 L26 96 C26 97 27 98 28 98 L56 98 C78 98 94 80 94 56 L94 52 C94 28 78 10 56 10 L28 10 C27 10 26 11 26 12 L26 18 L36 12 L56 12 C76 12 90 28 90 52 L90 56 C90 78 76 94 56 94 L36 94 Z" fill="url(#dSideFb)"/>
                      <path d="M16 14 C16 10 20 4 26 4 L54 4 C80 4 98 24 98 50 C98 76 80 96 54 96 L26 96 C20 96 16 90 16 86 Z M36 20 L36 80 L54 80 C68 80 78 68 78 50 C78 32 68 20 54 20 Z" fill="url(#dGradF)"/>
                      <path d="M16 14 C16 10 20 4 26 4 L54 4 C80 4 98 24 98 50" stroke="url(#dBevelF)" strokeWidth="3" fill="none"/>
                      <path d="M36 20 L54 20 C68 20 78 32 78 50" stroke="rgba(0,0,0,0.2)" strokeWidth="1.5" fill="none"/>
                    </g>
                  </svg>
                </div>
                <span className="font-bold">Disciplo</span>
              </div>
              <p className="text-gray-400 text-sm">Épargne verrouillée, richesse garantie.</p>
            </div>

            <div>
              <h4 className="font-bold mb-4">Produit</h4>
              <ul className="space-y-2 text-gray-400 text-sm">
                <li><Link href="#" className="hover:text-white transition">Fonctionnalités</Link></li>
                <li><Link href="#" className="hover:text-white transition">Tarifs</Link></li>
                <li><Link href="#" className="hover:text-white transition">Blog</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="font-bold mb-4">Légal</h4>
              <ul className="space-y-2 text-gray-400 text-sm">
                <li><Link href="#" className="hover:text-white transition">CGU</Link></li>
                <li><Link href="#" className="hover:text-white transition">Confidentialité</Link></li>
                <li><Link href="#" className="hover:text-white transition">Cookies</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="font-bold mb-4">Réseaux</h4>
              <ul className="space-y-2 text-gray-400 text-sm">
                <li><Link href="#" className="hover:text-white transition">Twitter</Link></li>
                <li><Link href="#" className="hover:text-white transition">LinkedIn</Link></li>
                <li><Link href="#" className="hover:text-white transition">Instagram</Link></li>
              </ul>
            </div>
          </div>

          <div className="border-t border-gray-800 pt-8 text-center text-gray-400 text-sm">
            <p>&copy; 2024 Disciplo. Tous droits réservés.</p>
          </div>
        </div>
      </footer>

      {/* Modal CTA */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-8 relative">
            <button
              onClick={() => setShowModal(false)}
              className="absolute top-4 right-4 text-gray-500 hover:text-[#10B981] text-2xl transition"
            >
              ✕
            </button>
            <h3 className="text-2xl font-bold bg-gradient-to-r from-[#1F2937] to-[#10B981] bg-clip-text text-transparent mb-2">Prêt à commencer ?</h3>
            <p className="text-gray-600 mb-6">
              Rejoignez Disciplo et commencez votre épargne disciplinée dès maintenant.
            </p>
            <Link
              href="/register"
              className="block text-center px-6 py-3 bg-gradient-to-r from-[#10B981] to-[#FCD34D] text-black font-bold rounded-lg hover:shadow-lg transition mb-3 shadow-md"
            >
              Créer mon profil
            </Link>
            <Link
              href="/login"
              className="block text-center px-6 py-3 border-2 border-[#10B981] text-[#10B981] font-bold rounded-lg hover:bg-[#10B981]/5 transition"
            >
              J'ai déjà un compte
            </Link>
          </div>
        </div>
      )}


    </div>
  );
}
