'use client';

import Link from 'next/link';
import { useState, useEffect, useRef } from 'react';
import { motion, useInView, AnimatePresence } from 'framer-motion';
import { useI18n } from '@/providers/I18nProvider';
import LanguageSelector from '@/components/LanguageSelector';
import CurrencySelector from '@/components/CurrencySelector';

// ── Logo ──────────────────────────────────────────────────────────────────────
function Logo({ size = 40 }: { size?: number }) {
  return (
    <div className="rounded-xl bg-gradient-to-br from-gray-800 to-gray-900 border border-emerald-500/20 flex items-center justify-center flex-shrink-0"
      style={{ width: size, height: size, boxShadow: '0 0 14px rgba(16,185,129,0.2)' }}>
      <svg width={size * 0.6} height={size * 0.6} viewBox="0 0 100 100">
        <defs>
          <linearGradient id="lg1" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#064E3B"/><stop offset="40%" stopColor="#10B981"/><stop offset="100%" stopColor="#86EFAC"/>
          </linearGradient>
          <linearGradient id="lg2" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#065F46"/><stop offset="100%" stopColor="#022C22"/>
          </linearGradient>
          <linearGradient id="lg3" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#86EFAC" stopOpacity="0.9"/><stop offset="100%" stopColor="#22C55E" stopOpacity="0"/>
          </linearGradient>
          <filter id="ds"><feDropShadow dx="1" dy="3" stdDeviation="2" floodColor="#000" floodOpacity="0.5"/></filter>
        </defs>
        <g filter="url(#ds)">
          <path d="M26 90L26 96C26 97 27 98 28 98L56 98C78 98 94 80 94 56L94 52C94 28 78 10 56 10L28 10C27 10 26 11 26 12L26 18L36 12L56 12C76 12 90 28 90 52L90 56C90 78 76 94 56 94L36 94Z" fill="url(#lg2)"/>
          <path d="M16 14C16 10 20 4 26 4L54 4C80 4 98 24 98 50C98 76 80 96 54 96L26 96C20 96 16 90 16 86ZM36 20L36 80L54 80C68 80 78 68 78 50C78 32 68 20 54 20Z" fill="url(#lg1)"/>
          <path d="M16 14C16 10 20 4 26 4L54 4C80 4 98 24 98 50" stroke="url(#lg3)" strokeWidth="3" fill="none"/>
        </g>
      </svg>
    </div>
  );
}

// ── Barre de progression animée ───────────────────────────────────────────────
function AnimatedBar({ pct, delay = 0 }: { pct: number; delay?: number }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  return (
    <div ref={ref} className="w-full bg-gray-300/30 dark:bg-gray-700 rounded-full h-3 overflow-hidden shadow-inner">
      <motion.div
        className="h-full rounded-full bg-gradient-to-r from-[#10B981] via-emerald-400 to-[#FCD34D]"
        style={{ boxShadow: '0 0 10px rgba(16,185,129,0.5)' }}
        initial={{ width: 0 }}
        animate={inView ? { width: `${pct}%` } : { width: 0 }}
        transition={{ duration: 1.3, delay, ease: [0.25, 1, 0.5, 1] }}
      />
    </div>
  );
}

// ── Carte coffre — identique au dashboard ─────────────────────────────────────
function VaultCardHero({ name, current, goal, unlockDate, index }: {
  name: string; current: number; goal: number; unlockDate: string; index: number;
}) {
  const pct = Math.round((current / goal) * 100);
  const done = current >= goal;

  return (
    <motion.div
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 0.6 + index * 0.15, duration: 0.6, ease: [0.25, 1, 0.5, 1] }}
      whileHover={{ y: -2, boxShadow: '0 8px 32px rgba(16,185,129,0.12)' }}
      className="relative rounded-2xl p-4 overflow-hidden transition-all duration-200"
      style={{
        background: 'rgba(0,0,0,0.45)',
        border: '1px solid rgba(255,255,255,0.08)',
        borderLeftWidth: '3px',
        borderLeftColor: '#374151',
        backdropFilter: 'blur(8px)',
      }}
    >
      {/* Bande haut */}
      <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-white/15 via-white/8 to-transparent" />

      {/* Cadenas translucide fond */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <svg className="w-28 h-28 opacity-[0.07]" fill={done ? '#10B981' : '#ef4444'} viewBox="0 0 24 24">
          {done
            ? <path d="M18 10h-1V7c0-2.76-2.24-5-5-5S7 4.24 7 7h2c0-1.66 1.34-3 3-3s3 1.34 3 3v3H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V12c0-1.1-.9-2-2-2z"/>
            : <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zM9 8V6c0-1.66 1.34-3 3-3s3 1.34 3 3v2H9z"/>
          }
        </svg>
      </div>

      {/* Header */}
      <div className="flex items-start justify-between mb-3 relative">
        <div className="min-w-0">
          <p className="text-[10px] font-black text-[#10B981] uppercase tracking-wider">Disciplo</p>
          <h4 className="text-base font-black text-white mt-1 truncate">{name}</h4>
        </div>
        <span className={`flex-shrink-0 inline-block px-2.5 py-1 rounded-full font-black text-xs ml-2 ${done ? 'bg-green-500/20 text-green-400' : 'bg-blue-500/20 text-blue-300'}`}>
          {done ? 'Complété' : 'En cours'}
        </span>
      </div>

      {/* Montants + barre */}
      <div className="relative mb-3">
        <div className="flex justify-between mb-2">
          <span className="text-sm font-bold text-gray-200">
            {current.toLocaleString('fr-FR')}€ / {goal.toLocaleString('fr-FR')}€
          </span>
          <span className="px-2.5 py-0.5 bg-[#10B981]/20 text-[#10B981] font-black text-xs rounded-full">{pct}%</span>
        </div>
        <AnimatedBar pct={pct} delay={0.8 + index * 0.15} />
      </div>

      {/* Date */}
      <div className="relative flex items-center gap-1.5 text-xs text-gray-400 mb-3 bg-white/5 rounded-lg px-2.5 py-1.5">
        <svg className="w-3.5 h-3.5 text-gray-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
        </svg>
        <span>Déverrouillé : {unlockDate}</span>
      </div>

      {/* Boutons */}
      <div className="relative flex gap-2">
        <div className="flex-1 px-3 py-2 bg-gradient-to-r from-[#10B981] to-[#06D6A0] text-white font-bold rounded-lg text-xs text-center shadow">
          Dépôt
        </div>
        <div className="flex-1 px-3 py-2 bg-white/10 text-white font-bold rounded-lg text-xs text-center">
          Retrait
        </div>
      </div>
    </motion.div>
  );
}

// ── Dashboard hero flottant ────────────────────────────────────────────────────
function HeroDashboard() {
  const vaults = [
    { name: 'Vacances Ibiza',  current: 2400, goal: 4000, unlockDate: '15 Juin 2026' },
    { name: 'Nouvel iPhone',   current: 750,  goal: 1200, unlockDate: '30 Juil. 2026' },
    { name: 'Épargne urgence', current: 1800, goal: 3000, unlockDate: 'Sans limite' },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 1, delay: 0.3, ease: [0.25, 1, 0.5, 1] }}
      className="relative"
    >
      {/* Glow arrière — ombre verte légère */}
      <div className="absolute -inset-14 rounded-3xl pointer-events-none"
        style={{ background: 'radial-gradient(ellipse at 50% 60%, rgba(16,185,129,0.18) 0%, rgba(16,185,129,0.05) 50%, transparent 75%)', filter: 'blur(80px)' }} />

      {/* Fenêtre dashboard */}
      <div className="relative rounded-3xl overflow-hidden"
        style={{
          background: '#0a0a0a',
          border: '1px solid rgba(0,255,136,0.15)',
          boxShadow: '0 0 20px #00ff8844, 0 0 60px #00ff8822, 0 32px 80px rgba(0,0,0,0.7)',
        }}>

        {/* Barre titre macOS */}
        <div className="px-5 pt-4 pb-3 border-b border-white/[0.06] flex items-center justify-between"
          style={{ background: 'rgba(255,255,255,0.02)' }}>
          <div className="flex items-center gap-3">
            <Logo size={30} />
            <div>
              <p className="text-white font-black text-sm leading-none">Mes Coffres</p>
              <p className="text-emerald-400 text-[11px] mt-0.5">3 actifs · 4 950 € épargnés</p>
            </div>
          </div>
          <div className="flex gap-1.5">
            <div className="w-3 h-3 rounded-full bg-red-400/70" />
            <div className="w-3 h-3 rounded-full bg-yellow-400/70" />
            <div className="w-3 h-3 rounded-full bg-emerald-400/70" />
          </div>
        </div>

        {/* Coffres */}
        <div className="p-4 space-y-3">
          {vaults.map((v, i) => (
            <VaultCardHero key={i} index={i} {...v} />
          ))}
        </div>

        {/* Total */}
        <div className="px-4 pb-4">
          <div className="rounded-2xl px-4 py-3 flex items-center justify-between"
            style={{ background: 'linear-gradient(135deg, rgba(16,185,129,0.1) 0%, rgba(20,184,166,0.05) 100%)', border: '1px solid rgba(16,185,129,0.15)' }}>
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl flex items-center justify-center"
                style={{ background: 'rgba(16,185,129,0.12)', border: '1px solid rgba(16,185,129,0.2)' }}>
                <svg className="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/>
                </svg>
              </div>
              <div>
                <p className="text-emerald-400 text-xs font-black">Total verrouillé</p>
                <p className="text-white text-base font-black">4 950 €</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-gray-500 text-[10px]">Objectif global</p>
              <p className="text-gray-300 text-sm font-bold">8 200 €</p>
            </div>
          </div>
        </div>
      </div>

      {/* Badge flottant haut-droite */}
      <motion.div
        className="absolute -top-4 -right-5 rounded-2xl px-3 py-2"
        style={{
          background: 'rgba(15,28,22,0.92)',
          backdropFilter: 'blur(12px)',
          border: '1px solid rgba(16,185,129,0.3)',
          boxShadow: '0 8px 28px rgba(0,0,0,0.4), 0 0 12px rgba(16,185,129,0.15)',
        }}
        animate={{ y: [0, -5, 0] }}
        transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
      >
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center">
            <svg className="w-4 h-4 text-emerald-400" fill="currentColor" viewBox="0 0 24 24">
              <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zM9 8V6c0-1.66 1.34-3 3-3s3 1.34 3 3v2H9z"/>
            </svg>
          </div>
          <div>
            <p className="text-emerald-400 font-black text-xs">Protégé</p>
            <p className="text-gray-300 text-[10px]">Aucun retrait</p>
          </div>
        </div>
      </motion.div>

      {/* Badge flottant bas-gauche */}
      <motion.div
        className="absolute -bottom-4 -left-5 rounded-2xl px-3 py-2"
        style={{
          background: 'rgba(15,28,22,0.92)',
          backdropFilter: 'blur(12px)',
          border: '1px solid rgba(16,185,129,0.2)',
          boxShadow: '0 8px 28px rgba(0,0,0,0.4)',
        }}
        animate={{ y: [0, 5, 0] }}
        transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut', delay: 0.6 }}
      >
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-emerald-500/15 flex items-center justify-center">
            <svg className="w-3.5 h-3.5 text-emerald-400" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M12 7a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0V8.414l-4.293 4.293a1 1 0 01-1.414 0L8 10.414l-4.293 4.293a1 1 0 01-1.414-1.414l5-5a1 1 0 011.414 0L11 10.586 14.586 7H12z" clipRule="evenodd"/>
            </svg>
          </div>
          <div>
            <p className="text-emerald-400 font-black text-[10px]">+23% ce mois</p>
            <p className="text-gray-500 text-[9px]">Progression</p>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ── Particules ────────────────────────────────────────────────────────────────
function Particles() {
  const dots = Array.from({ length: 24 }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    y: Math.random() * 100,
    size: Math.random() * 2 + 1,
    duration: Math.random() * 6 + 5,
    delay: Math.random() * 4,
  }));
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {dots.map(d => (
        <motion.div key={d.id} className="absolute rounded-full bg-emerald-400/25"
          style={{ left: `${d.x}%`, top: `${d.y}%`, width: d.size, height: d.size }}
          animate={{ opacity: [0.1, 0.5, 0.1], scale: [1, 1.4, 1] }}
          transition={{ duration: d.duration, repeat: Infinity, delay: d.delay, ease: 'easeInOut' }}
        />
      ))}
    </div>
  );
}

// ── FadeIn wrapper ────────────────────────────────────────────────────────────
function FadeIn({ children, delay = 0, className = '' }: { children: React.ReactNode; delay?: number; className?: string }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-60px' });
  return (
    <motion.div ref={ref} initial={{ opacity: 0, y: 28 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.7, delay, ease: [0.25, 1, 0.5, 1] }}
      className={className}>
      {children}
    </motion.div>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
export default function LandingPage() {
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState<'features' | 'how' | null>(null);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const h = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', h);
    return () => window.removeEventListener('scroll', h);
  }, []);

  return (
    <div className="min-h-screen text-white" style={{ background: '#000000' }}>

      {/* ── Fond global — grain uniquement ── */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute inset-0 opacity-[0.022]"
          style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg viewBox=\'0 0 256 256\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'n\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.85\' numOctaves=\'4\' stitchTiles=\'stitch\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23n)\'/%3E%3C/svg%3E")', backgroundSize: '128px' }} />
      </div>

      {/* ── Navbar ── */}
      <nav className={`fixed top-0 w-full z-50 transition-all duration-300 ${scrolled ? 'border-b border-white/[0.06]' : ''}`}
        style={{ backdropFilter: scrolled ? 'blur(20px)' : 'none', background: scrolled ? 'rgba(8,12,10,0.92)' : 'transparent' }}>
        <div className="max-w-7xl mx-auto px-5 md:px-8 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <Logo size={36} />
            <span className="font-black text-xl text-white tracking-tight">Disciplo</span>
          </Link>
          <div className="hidden md:flex items-center gap-8">
            <button onClick={() => setActiveTab(activeTab === 'features' ? null : 'features')}
              className="text-gray-400 hover:text-emerald-400 transition font-semibold text-sm">{t('Fonctionnalités')}</button>
            <button onClick={() => setActiveTab(activeTab === 'how' ? null : 'how')}
              className="text-gray-400 hover:text-emerald-400 transition font-semibold text-sm">{t('Comment ça marche')}</button>
            <Link href="/pricing" className="text-gray-400 hover:text-emerald-400 transition font-semibold text-sm">{t('Tarifs')}</Link>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-1.5">
              <CurrencySelector dropUp={false} />
              <LanguageSelector dropUp={false} />
            </div>
            <Link href="/login" className="px-4 py-2 text-sm text-gray-300 hover:text-white font-semibold rounded-xl transition hover:bg-white/5">
              {t('Connexion')}
            </Link>
            <Link href="/register"
              className="relative px-5 py-2.5 text-sm font-black rounded-xl overflow-hidden group text-black"
              style={{ background: 'linear-gradient(135deg, #10B981, #14B8A6)', boxShadow: '0 0 22px rgba(16,185,129,0.45)' }}>
              {t("S'inscrire")}
              <div className="absolute inset-0 bg-white/0 group-hover:bg-white/10 transition-all duration-200" />
            </Link>
          </div>
        </div>
      </nav>

      {/* ── HERO ── */}
      <section className="relative pt-20 md:pt-24 pb-16 md:pb-24 px-5 md:px-8">
        <div className="max-w-7xl mx-auto grid md:grid-cols-2 gap-14 md:gap-20 items-start">

          {/* Gauche */}
          <div>
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 mb-7 border border-emerald-500/25"
              style={{ background: 'rgba(16,185,129,0.08)', backdropFilter: 'blur(8px)' }}>
              <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-emerald-400 text-xs font-bold tracking-wide uppercase">Épargne nouvelle génération</span>
            </motion.div>

            <h1 className="font-black leading-[1.05] mb-6" style={{ fontSize: 'clamp(3.6rem, 7.5vw, 7rem)' }}>
              <motion.span
                className="inline-block text-white"
                initial={{ opacity: 0, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.1, ease: [0.25, 1, 0.5, 1] }}
              >Épargne&nbsp;</motion.span>
              <motion.span
                className="inline-block"
                initial={{ opacity: 0, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.22, ease: [0.25, 1, 0.5, 1] }}
                style={{ background: 'linear-gradient(135deg, #10B981, #34d399, #14B8A6)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', filter: 'drop-shadow(0 0 24px rgba(16,185,129,0.75)) drop-shadow(0 0 60px rgba(16,185,129,0.35))' }}
              >verrouillée,</motion.span>
              <br />
              <motion.span
                className="inline-block text-white"
                initial={{ opacity: 0, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.36, ease: [0.25, 1, 0.5, 1] }}
              >richesse&nbsp;</motion.span>
              <motion.span
                className="inline-block"
                initial={{ opacity: 0, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.5, ease: [0.25, 1, 0.5, 1] }}
                style={{ background: 'linear-gradient(135deg, #10B981, #34d399, #14B8A6)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', filter: 'drop-shadow(0 0 24px rgba(16,185,129,0.75)) drop-shadow(0 0 60px rgba(16,185,129,0.35))' }}
              >garantie.</motion.span>
            </h1>

            <motion.p initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.2 }}
              className="text-gray-400 text-lg md:text-xl leading-relaxed mb-9 max-w-lg">
              Atteins tes objectifs financiers avec un système qui t'empêche d'abandonner.
            </motion.p>

            <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.3 }}
              className="flex flex-col sm:flex-row gap-4 mb-10">
              <Link href="/register"
                className="inline-flex items-center justify-center gap-2.5 px-7 py-4 font-black text-base rounded-2xl text-black transition-all duration-300 group overflow-hidden relative"
                style={{ background: 'linear-gradient(135deg, #10B981, #14B8A6)', boxShadow: '0 0 32px rgba(16,185,129,0.55), 0 6px 28px rgba(0,0,0,0.3)' }}>
                {t('Créer mon coffre')}
                <svg className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 7l5 5m0 0l-5 5m5-5H6"/>
                </svg>
                <div className="absolute inset-0 bg-white/0 group-hover:bg-white/10 transition-all" />
              </Link>
              <button onClick={() => setActiveTab('how')}
                className="inline-flex items-center justify-center gap-2 px-7 py-4 font-bold text-base rounded-2xl border border-white/10 text-gray-300 hover:text-white hover:border-emerald-500/35 hover:bg-emerald-500/5 transition-all duration-300">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"/>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
                </svg>
                {t('Voir comment ça marche')}
              </button>
            </motion.div>

            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.55 }}
              className="flex flex-wrap gap-5">
              {['Zéro retrait anticipé', '100% sécurisé', 'Discipline automatique'].map((label, i) => (
                <div key={i} className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0"
                    style={{ background: 'rgba(16,185,129,0.15)', border: '1px solid rgba(16,185,129,0.4)' }}>
                    <svg className="w-2.5 h-2.5 text-emerald-400" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/>
                    </svg>
                  </div>
                  <span className="text-gray-400 text-sm">{label}</span>
                </div>
              ))}
            </motion.div>
          </div>

          {/* Dashboard droite */}
          <div className="hidden md:block relative py-10 px-6">
            <HeroDashboard />
          </div>
        </div>
      </section>

      {/* ── Tabs content ── */}
      <AnimatePresence>
        {activeTab && (
          <motion.section key={activeTab}
            initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.4 }}
            className="overflow-hidden border-y border-white/[0.06]"
            style={{ background: 'rgba(16,185,129,0.03)', backdropFilter: 'blur(20px)' }}>
            <div className="max-w-7xl mx-auto px-5 md:px-8 py-16">
              <div className="flex justify-end mb-10">
                <button onClick={() => setActiveTab(null)}
                  className="w-8 h-8 rounded-full border border-white/10 flex items-center justify-center text-gray-400 hover:text-white hover:border-white/25 transition">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/></svg>
                </button>
              </div>

              {activeTab === 'how' && (
                <div>
                  <h2 className="text-3xl md:text-4xl font-black text-center mb-3">
                    <span style={{ background: 'linear-gradient(135deg, #fff, #10B981)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                      Comment ça marche
                    </span>
                  </h2>
                  <p className="text-center text-gray-500 mb-12 max-w-xl mx-auto">Trois étapes simples pour reprendre le contrôle de ton épargne</p>
                  <div className="grid md:grid-cols-3 gap-6">
                    {[
                      { step: '01', title: 'Crée ton coffre', desc: "Définis ton objectif d'épargne, la date limite et le montant." },
                      { step: '02', title: 'Épargne progressivement', desc: 'Verse des montants réguliers. Ton coffre accumule et te motive.' },
                      { step: '03', title: 'Atteins ton objectif', desc: 'À la date limite, accède à ton épargne. Mission accomplie.' },
                    ].map((item, i) => (
                      <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
                        className="rounded-2xl p-7 border border-white/[0.06] text-center"
                        style={{ background: 'rgba(16,185,129,0.04)' }}
                        whileHover={{ y: -4, boxShadow: '0 12px 40px rgba(16,185,129,0.1)', borderColor: 'rgba(16,185,129,0.2)' }}>
                        <div className="w-12 h-12 rounded-full mx-auto mb-5 flex items-center justify-center font-black text-lg"
                          style={{ background: 'linear-gradient(135deg, rgba(16,185,129,0.2), rgba(20,184,166,0.1))', border: '1px solid rgba(16,185,129,0.3)', color: '#10B981' }}>
                          {item.step}
                        </div>
                        <h3 className="text-white font-black text-xl mb-3">{item.title}</h3>
                        <p className="text-gray-500 text-sm leading-relaxed">{item.desc}</p>
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'features' && (
                <div>
                  <h2 className="text-3xl md:text-4xl font-black text-center mb-3">
                    <span style={{ background: 'linear-gradient(135deg, #fff, #10B981)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                      Pourquoi Disciplo
                    </span>
                  </h2>
                  <p className="text-center text-gray-500 mb-12 max-w-xl mx-auto">Des outils pensés pour construire ta discipline financière</p>
                  <div className="grid md:grid-cols-3 gap-5">
                    {[
                      { title: 'Coffres illimités', desc: 'Autant de coffres que tu veux pour tous tes objectifs.' },
                      { title: 'Pénalité dissuasive', desc: "Retrait anticipé impossible sans payer le prix. Ça discipline." },
                      { title: 'Statistiques détaillées', desc: 'Graphiques et rapports pour suivre ta progression.' },
                      { title: 'Sécurité garantie', desc: 'Données chiffrées, infrastructure certifiée.' },
                      { title: 'Coffres partagés Duo', desc: 'Épargnez en couple ou en duo avec responsabilité mutuelle.' },
                      { title: 'Tarif transparent', desc: "Dès 9,99€/mois. Aucun frais caché. Annulez quand vous voulez." },
                    ].map((f, i) => (
                      <motion.div key={i} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}
                        className="rounded-2xl p-6 border border-white/[0.06]"
                        style={{ background: 'rgba(255,255,255,0.02)' }}
                        whileHover={{ y: -4, boxShadow: '0 12px 40px rgba(16,185,129,0.08)', borderColor: 'rgba(16,185,129,0.18)' }}>
                        <div className="w-9 h-9 rounded-xl mb-4 flex items-center justify-center"
                          style={{ background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.2)' }}>
                          <div className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                        </div>
                        <h3 className="text-white font-black text-lg mb-2">{f.title}</h3>
                        <p className="text-gray-500 text-sm leading-relaxed">{f.desc}</p>
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* ── STATS ── */}
      <section className="py-16 px-5 md:px-8 border-y border-white/[0.06]"
        style={{ background: 'rgba(16,185,129,0.04)' }}>
        <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-6">
          {[
            { value: '4 800+', label: 'Membres actifs' },
            { value: '2,3M€',  label: 'Épargnés au total' },
            { value: '94%',    label: 'Objectifs atteints' },
            { value: '4.9/5',  label: 'Note utilisateurs' },
          ].map((stat, i) => (
            <FadeIn key={i} delay={i * 0.08}>
              <div className="text-center">
                <p className="font-black text-2xl md:text-3xl"
                  style={{ background: 'linear-gradient(135deg, #fff 20%, #10B981)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                  {stat.value}
                </p>
                <p className="text-gray-500 text-sm mt-1">{stat.label}</p>
              </div>
            </FadeIn>
          ))}
        </div>
      </section>

      {/* ── TÉMOIGNAGES ── */}
      <section className="py-20 md:py-28 px-5 md:px-8">
        <div className="max-w-7xl mx-auto">
          <FadeIn className="text-center mb-14">
            <p className="text-emerald-400 text-xs font-bold tracking-widest uppercase mb-3">Témoignages</p>
            <h2 className="text-3xl md:text-4xl font-black"
              style={{ background: 'linear-gradient(135deg, #fff 30%, #10B981)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              Ils nous font confiance
            </h2>
          </FadeIn>
          <div className="grid md:grid-cols-3 gap-5">
            {[
              { name: 'Antoine B.', date: 'Depuis fév. 2024', quote: "J'ai toujours dépensé sans épargner. Avec Disciplo, j'ai mis 3 500€ de côté en 6 mois pour mon voyage.", initials: 'AB', bg: '#ef4444' },
              { name: 'Valérie M.',  date: 'Depuis jan. 2026', quote: "La pénalité à 3,99€ c'est justement ce qui me pousse à pas craquer. Ça fonctionne vraiment bien.",        initials: 'VM', bg: '#f59e0b' },
              { name: 'Lucas D.',   date: 'Depuis mars 2026', quote: "Mon compte courant était trop accessible. Avec les coffres verrouillés, mes économies sont enfin sécurisées.", initials: 'LD', bg: '#3b82f6' },
            ].map((t, i) => (
              <FadeIn key={i} delay={i * 0.1}>
                <motion.div className="rounded-2xl p-6 border border-white/[0.06] h-full flex flex-col"
                  style={{ background: 'rgba(255,255,255,0.025)', backdropFilter: 'blur(10px)' }}
                  whileHover={{ y: -4, borderColor: 'rgba(16,185,129,0.15)', boxShadow: '0 20px 60px rgba(0,0,0,0.35), 0 0 28px rgba(16,185,129,0.06)' }}
                  transition={{ duration: 0.25 }}>
                  <div className="flex gap-0.5 mb-4">
                    {[...Array(5)].map((_, j) => (
                      <svg key={j} className="w-4 h-4 text-emerald-400" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/>
                      </svg>
                    ))}
                  </div>
                  <p className="text-gray-300 text-sm leading-relaxed flex-1 mb-6">"{t.quote}"</p>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-black text-sm flex-shrink-0"
                      style={{ background: t.bg }}>
                      {t.initials}
                    </div>
                    <div>
                      <p className="text-white font-bold text-sm">{t.name}</p>
                      <p className="text-gray-600 text-xs">{t.date}</p>
                    </div>
                  </div>
                </motion.div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* ── PRICING ── */}
      <section className="py-20 md:py-28 px-5 md:px-8 border-t border-white/[0.06]"
        style={{ background: 'rgba(0,0,0,0.2)' }}>
        <div className="max-w-6xl mx-auto">
          <FadeIn className="text-center mb-14">
            <p className="text-emerald-400 text-xs font-bold tracking-widest uppercase mb-3">Tarifs</p>
            <h2 className="text-3xl md:text-4xl font-black mb-3"
              style={{ background: 'linear-gradient(135deg, #fff 30%, #10B981)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              Nos abonnements
            </h2>
            <p className="text-gray-500">Choisissez le plan qui vous correspond</p>
          </FadeIn>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Pro */}
            <FadeIn delay={0}>
              <motion.div className="rounded-2xl p-7 border border-white/[0.07] flex flex-col h-full"
                style={{ background: 'rgba(255,255,255,0.03)' }}
                whileHover={{ y: -6, boxShadow: '0 20px 60px rgba(0,0,0,0.4), 0 0 24px rgba(16,185,129,0.07)' }}
                transition={{ duration: 0.25 }}>
                <div className="mb-7">
                  <p className="text-emerald-400 text-xs font-black uppercase tracking-widest mb-4">Pro</p>
                  <div className="flex items-end gap-1">
                    <span className="text-white font-black text-5xl">9,99</span>
                    <span className="text-gray-500 mb-2">€/mois</span>
                  </div>
                </div>
                <div className="space-y-2.5 mb-8 flex-1">
                  {([
                    [true,  "Coffres d'épargne illimités"],
                    [true,  'Coffre Fort personnel'],
                    [true,  'Dates limite personnalisées'],
                    [true,  'Pénalité retrait fixe à 3,99€'],
                    [true,  'Statistiques et graphiques'],
                    [true,  'Rappels par email'],
                    [true,  'Messagerie directe'],
                    [false, 'Pénalité personnalisable'],
                    [false, 'Coffres partagés (duo)'],
                  ] as [boolean, string][]).map(([ok, label], i) => (
                    <div key={i} className="flex items-center gap-2.5">
                      {ok
                        ? <svg className="w-4 h-4 text-emerald-400 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/></svg>
                        : <svg className="w-4 h-4 text-white/10 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/></svg>
                      }
                      <span className={`text-sm ${ok ? 'text-gray-300' : 'text-white/20 line-through'}`}>{label}</span>
                    </div>
                  ))}
                </div>
                <Link href="/register" className="block text-center py-3.5 rounded-xl font-black text-sm border border-white/10 text-white hover:border-emerald-500/35 hover:bg-emerald-500/5 transition-all duration-300">
                  Choisir Pro
                </Link>
              </motion.div>
            </FadeIn>

            {/* Premium */}
            <FadeIn delay={0.1}>
              <motion.div className="rounded-2xl p-7 flex flex-col h-full relative overflow-hidden md:-mt-3 md:-mb-3"
                style={{ background: 'linear-gradient(135deg, rgba(16,185,129,0.11) 0%, rgba(20,184,166,0.05) 100%)', border: '1px solid rgba(16,185,129,0.28)', boxShadow: '0 0 40px rgba(16,185,129,0.1)' }}
                whileHover={{ y: -4, boxShadow: '0 28px 80px rgba(0,0,0,0.4), 0 0 50px rgba(16,185,129,0.18)' }}
                transition={{ duration: 0.25 }}>
                <div className="absolute top-4 right-4 px-3 py-1 rounded-full text-[10px] font-black text-black"
                  style={{ background: 'linear-gradient(135deg, #10B981, #14B8A6)' }}>POPULAIRE</div>
                <div className="mb-7">
                  <p className="text-emerald-400 text-xs font-black uppercase tracking-widest mb-4">Premium</p>
                  <div className="flex items-end gap-1">
                    <span className="font-black text-5xl" style={{ background: 'linear-gradient(135deg, #10B981, #34d399)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>19,99</span>
                    <span className="text-gray-400 mb-2">€/mois</span>
                  </div>
                </div>
                <div className="space-y-2.5 mb-8 flex-1">
                  {["Coffres d'épargne illimités", 'Coffre Fort personnel', 'Dates limite personnalisées', 'Pénalité personnalisable (dès 1€)', 'Statistiques et graphiques', 'Rappels par email', 'Convertisseur de devises', 'Coffres partagés (duo)', 'Messagerie & messages vocaux', 'Indicateur de frappe en direct'].map((label, i) => (
                    <div key={i} className="flex items-center gap-2.5">
                      <svg className="w-4 h-4 text-emerald-400 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/></svg>
                      <span className="text-sm text-gray-200">{label}</span>
                    </div>
                  ))}
                </div>
                <Link href="/register" className="block text-center py-3.5 rounded-xl font-black text-sm text-black hover:opacity-90 transition-all"
                  style={{ background: 'linear-gradient(135deg, #10B981, #14B8A6)', boxShadow: '0 0 18px rgba(16,185,129,0.3)' }}>
                  Choisir Premium
                </Link>
              </motion.div>
            </FadeIn>

            {/* Annuel */}
            <FadeIn delay={0.2}>
              <motion.div className="rounded-2xl p-7 border border-white/[0.07] flex flex-col h-full relative"
                style={{ background: 'rgba(255,255,255,0.03)' }}
                whileHover={{ y: -6, boxShadow: '0 20px 60px rgba(0,0,0,0.4), 0 0 24px rgba(252,211,77,0.06)' }}
                transition={{ duration: 0.25 }}>
                <div className="absolute top-4 right-4 px-3 py-1 rounded-full text-[10px] font-black bg-yellow-400 text-black">-30%</div>
                <div className="mb-7">
                  <p className="text-yellow-400 text-xs font-black uppercase tracking-widest mb-4">Annuel</p>
                  <div className="flex items-end gap-1">
                    <span className="font-black text-5xl" style={{ background: 'linear-gradient(135deg, #fcd34d, #fbbf24)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>80,00</span>
                    <span className="text-gray-500 mb-2">€/an</span>
                  </div>
                  <p className="text-gray-600 text-xs mt-1">soit 6,67€/mois — économisez 30%</p>
                </div>
                <div className="space-y-2.5 mb-8 flex-1">
                  {["Tout ce qui est inclus dans Premium", 'Pénalité personnalisable (dès 1€)', 'Convertisseur de devises', 'Coffres partagés (duo)', 'Messagerie & messages vocaux', 'Indicateur de frappe en direct', 'Statistiques et graphiques', 'Rappels par email', 'Support prioritaire', 'Économisez 39,88€/an vs mensuel'].map((label, i) => (
                    <div key={i} className="flex items-center gap-2.5">
                      <svg className="w-4 h-4 text-yellow-400 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/></svg>
                      <span className="text-sm text-gray-300">{label}</span>
                    </div>
                  ))}
                </div>
                <Link href="/register" className="block text-center py-3.5 rounded-xl font-black text-sm text-black hover:opacity-90 transition-all"
                  style={{ background: 'linear-gradient(135deg, #fcd34d, #fbbf24)', boxShadow: '0 0 14px rgba(252,211,77,0.2)' }}>
                  Choisir Annuel
                </Link>
              </motion.div>
            </FadeIn>
          </div>
        </div>
      </section>

      {/* ── CTA FINAL ── */}
      <section className="py-20 md:py-28 px-5 md:px-8 relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none"
          style={{ background: 'radial-gradient(ellipse at 50% 50%, rgba(16,185,129,0.12) 0%, transparent 65%)', filter: 'blur(40px)' }} />
        <FadeIn>
          <div className="max-w-3xl mx-auto text-center relative">
            <p className="text-emerald-400 text-xs font-bold tracking-widest uppercase mb-4">Prêt à commencer ?</p>
            <h2 className="text-3xl md:text-5xl font-black mb-5 leading-tight"
              style={{ background: 'linear-gradient(135deg, #fff 30%, #10B981)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              Ta richesse commence<br />par un coffre verrouillé.
            </h2>
            <p className="text-gray-500 text-lg mb-10 max-w-xl mx-auto">
              Rejoins des milliers de membres qui construisent leur avenir financier avec discipline.
            </p>
            <Link href="/register"
              className="inline-flex items-center gap-3 px-10 py-5 rounded-2xl font-black text-lg text-black hover:opacity-90 hover:scale-[1.02] transition-all duration-300"
              style={{ background: 'linear-gradient(135deg, #10B981, #14B8A6)', boxShadow: '0 0 50px rgba(16,185,129,0.5), 0 10px 40px rgba(0,0,0,0.35)' }}>
              {t('Créer mon compte gratuitement')}
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 7l5 5m0 0l-5 5m5-5H6"/>
              </svg>
            </Link>
          </div>
        </FadeIn>
      </section>

      {/* ── FOOTER ── */}
      <footer className="border-t border-white/[0.05] py-12 md:py-16 px-5 md:px-8"
        style={{ background: 'rgba(0,0,0,0.35)' }}>
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-10">
            <div>
              <div className="flex items-center gap-2.5 mb-4">
                <Logo size={30} />
                <span className="font-black text-white">Disciplo</span>
              </div>
              <p className="text-gray-600 text-sm leading-relaxed">Épargne verrouillée,<br />richesse garantie.</p>
            </div>
            {[
              { title: 'Produit',  links: ['Fonctionnalités', 'Tarifs', 'Blog'] },
              { title: 'Légal',   links: ['CGU', 'Confidentialité', 'Cookies'] },
              { title: 'Réseaux', links: ['Twitter', 'LinkedIn', 'Instagram'] },
            ].map(col => (
              <div key={col.title}>
                <h4 className="font-black text-white text-sm mb-4 uppercase tracking-wider">{col.title}</h4>
                <ul className="space-y-2.5">
                  {col.links.map(l => (
                    <li key={l}><Link href="#" className="text-gray-600 hover:text-emerald-400 transition text-sm">{l}</Link></li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="border-t border-white/[0.05] pt-8 flex flex-col md:flex-row items-center justify-between gap-3">
            <p className="text-gray-700 text-sm">© 2025 Disciplo. Tous droits réservés.</p>
            <p className="text-gray-700 text-sm">Conçu pour les ambitieux</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
