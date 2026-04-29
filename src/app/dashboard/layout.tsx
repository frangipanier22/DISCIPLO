'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState, Suspense, useEffect, useCallback } from 'react';
import { useTheme } from '@/providers/ThemeProvider';
import { useSession, signOut } from 'next-auth/react';
import { useNotifications } from '@/providers/NotificationProvider';
import { useI18n } from '@/providers/I18nProvider';
import LanguageSelector from '@/components/LanguageSelector';
import CurrencySelector from '@/components/CurrencySelector';
import NotificationBell from '@/components/NotificationBell';

function DashboardLayoutInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false); // fermé par défaut sur mobile
  const { theme, toggleTheme } = useTheme();
  const { data: session, status } = useSession();
  const { t } = useI18n();

  // Compteurs temps réel depuis le NotificationProvider (remplace le polling)
  const { notifications } = useNotifications();

  // Calcul des badges sidebar depuis les notifications non lues
  const pendingInvitationsCount = notifications.filter(n => !n.read && n.type === 'invitation').length;
  const partnerDepositsCount    = notifications.filter(n => !n.read && n.type === 'deposit').length;
  const unreadMessagesCount     = notifications.filter(n => !n.read && (n.type === 'message' || n.type === 'withdraw_request')).length;

  const [subscriptionActive, setSubscriptionActive] = useState(false);
  const [duoVaults, setDuoVaults] = useState<{id:string;name:string;partner?:{id:string}|null}[]>([]);
  const [duoEmail, setDuoEmail] = useState('');
  const [duoVaultId, setDuoVaultId] = useState('');
  const [duoLoading, setDuoLoading] = useState(false);
  const [duoMsg, setDuoMsg] = useState<{type:'ok'|'err';text:string}|null>(null);
  const [duoOpen, setDuoOpen] = useState(false);
  const [duoLookup, setDuoLookup] = useState<{found:boolean;eligible:boolean;name?:string;reason?:string}|null>(null);
  const [duoLookupLoading, setDuoLookupLoading] = useState(false);

  // Ouvrir sidebar par défaut sur desktop
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768) setSidebarOpen(true);
      else setSidebarOpen(false);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Fermer sidebar sur mobile quand on change de page
  useEffect(() => {
    if (window.innerWidth < 768) setSidebarOpen(false);
  }, [pathname]);

  const fetchDuoVaults = useCallback(async () => {
    try {
      const res = await fetch('/api/vaults');
      if (res.ok) {
        const data = await res.json();
        setDuoVaults((data.vaults ?? []).filter((v: any) => !v.partner));
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (status !== 'authenticated') return;
    fetch('/api/user/subscription')
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        const plan = data?.subscription?.plan;
        const active = data?.subscription?.status === 'active';
        const isPremium = active && (plan === 'premium' || plan === 'annuel');
        setSubscriptionActive(isPremium);
        if (isPremium) fetchDuoVaults();
      })
      .catch(() => {});
  }, [status, fetchDuoVaults]);

  // (polling remplacé par SSE via NotificationProvider — voir src/providers/NotificationProvider.tsx)

  useEffect(() => {
    setDuoLookup(null);
    const email = duoEmail.trim();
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
  }, [duoEmail]);

  const handleDuoInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setDuoMsg(null);
    if (!duoVaultId) { setDuoMsg({type:'err', text:t('Sélectionnez un coffre')}); return; }
    if (!duoEmail.trim()) { setDuoMsg({type:'err', text:t('Entrez un email')}); return; }
    if (!duoLookup?.found || !duoLookup?.eligible) { setDuoMsg({type:'err', text:t("Ce compte n'est pas éligible au Duo.")}); return; }
    setDuoLoading(true);
    try {
      const res = await fetch(`/api/vaults/${duoVaultId}/invite`, {
        method: 'POST',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify({email: duoEmail.trim()}),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setDuoMsg({type:'ok', text:`Invitation envoyée à ${duoLookup.name} !`});
        setDuoEmail(''); setDuoVaultId(''); setDuoLookup(null);
        fetchDuoVaults();
      } else {
        setDuoMsg({type:'err', text: data.error || "Erreur lors de l'envoi."});
      }
    } catch {
      setDuoMsg({type:'err', text:'Erreur serveur.'});
    } finally {
      setDuoLoading(false);
    }
  };

  if (status === 'unauthenticated') { router.push('/login'); return null; }

  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-[#10B981] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400 font-semibold">{t('Chargement...')}</p>
        </div>
      </div>
    );
  }

  const userName = session?.user?.name || 'Utilisateur';
  const navItems = [
    { href: '/dashboard', label: t('Tableau de bord'), badge: 0, icon: (
      <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>
    )},
    { href: '/dashboard/coffres', label: t('Mes coffres'), badge: pendingInvitationsCount, icon: (
      <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
    )},
    { href: '/dashboard/statistiques', label: t('Statistiques'), badge: partnerDepositsCount, icon: (
      <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
    )},
    { href: '/dashboard/messages', label: t('Messages'), badge: unreadMessagesCount, icon: (
      <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
    )},
    { href: '/dashboard/coffrefort', label: t('Coffre Fort'), badge: 0, icon: (
      <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
    )},
    { href: '/dashboard/simulateur', label: t('Simulateur'), badge: 0, icon: (
      <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
    )},
    ...(subscriptionActive ? [{ href: '/dashboard/convertir', label: t('Convertisseur'), badge: 0, icon: (
      <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" /></svg>
    )}] : []),
  ];

  return (
    <div className="min-h-screen flex bg-[#FAF8F4] dark:bg-[#07070a]">

      {/* Overlay mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed top-0 left-0 h-screen z-40 flex flex-col
        bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 shadow-xl
        transition-transform duration-300
        w-64
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        {/* Logo */}
        <div className="p-5 flex items-center justify-between border-b border-gray-100 dark:border-gray-700 flex-shrink-0 sticky top-0 z-10 bg-white dark:bg-gray-800">
          <Link href="/" className="flex items-center gap-3" onClick={() => window.innerWidth < 768 && setSidebarOpen(false)}>
            <div className="w-10 h-10 bg-gradient-to-br from-gray-600 to-gray-700 dark:from-gray-700 dark:to-gray-800 rounded-xl flex items-center justify-center flex-shrink-0" style={{ boxShadow: '0 4px 10px rgba(0,0,0,0.3)' }}>
              <svg width="22" height="22" viewBox="0 0 100 100">
                <defs>
                  <linearGradient id="dGrad2" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#064E3B"/><stop offset="40%" stopColor="#10B981"/><stop offset="100%" stopColor="#86EFAC"/>
                  </linearGradient>
                </defs>
                <path d="M16 14 C16 10 20 4 26 4 L54 4 C80 4 98 24 98 50 C98 76 80 96 54 96 L26 96 C20 96 16 90 16 86 Z M36 20 L36 80 L54 80 C68 80 78 68 78 50 C78 32 68 20 54 20 Z" fill="url(#dGrad2)"/>
              </svg>
            </div>
            <span className="font-black text-gray-900 dark:text-white text-lg">Disciplo</span>
          </Link>
          <button onClick={() => setSidebarOpen(false)} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 transition md:hidden">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        {/* Nav scrollable */}
        <div className="flex-1 overflow-y-auto min-h-0 overscroll-contain" style={{ WebkitOverflowScrolling: 'touch' }}>
          <nav className="p-4 space-y-1">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-semibold text-sm ${
                  pathname === item.href
                    ? 'bg-gradient-to-r from-[#10B981] to-[#FCD34D] text-black shadow-md'
                    : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700/50'
                }`}
              >
                {item.icon}
                <span className="flex-1">{item.label}</span>
                {item.badge > 0 && (
                  <span className="ml-auto min-w-[20px] h-5 px-1.5 bg-red-500 text-white text-[10px] font-black rounded-full flex items-center justify-center">
                    {item.badge > 9 ? '9+' : item.badge}
                  </span>
                )}
              </Link>
            ))}
          </nav>

          {/* Bloc Duo */}
          {subscriptionActive && (
            <div className="px-4 pb-4">
              <div className="flex items-center gap-2 mb-3">
                <div className="flex-1 h-px bg-gray-200 dark:bg-gray-700" />
                <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">{t('Duo')}</span>
                <div className="flex-1 h-px bg-gray-200 dark:bg-gray-700" />
              </div>
              <button
                onClick={() => setDuoOpen(o => !o)}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-xl font-bold text-sm transition-all ${
                  duoOpen
                    ? 'bg-gradient-to-r from-purple-600 to-violet-600 text-white shadow-md'
                    : 'bg-gray-100 dark:bg-gray-700/60 text-gray-700 dark:text-gray-300 hover:bg-purple-50 dark:hover:bg-purple-900/30'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                  <span>{t('Coffres Duo')}</span>
                </div>
                <svg className={`w-3.5 h-3.5 transition-transform ${duoOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" /></svg>
              </button>

              {duoOpen && (
                <div className="mt-2 rounded-2xl overflow-hidden border border-purple-100 dark:border-purple-800/60 shadow-sm">
                  <div className="bg-gradient-to-r from-purple-600 to-violet-600 px-4 py-3">
                    <p className="text-white text-xs font-black uppercase tracking-wider">{t('Inviter un partenaire')}</p>
                  </div>
                  <form onSubmit={handleDuoInvite} className="bg-white dark:bg-gray-800 p-3 space-y-2.5">
                    {duoMsg && (
                      <div className={`flex items-start gap-1.5 text-xs font-semibold rounded-lg px-2.5 py-2 ${duoMsg.type === 'ok' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-600 border border-red-200'}`}>
                        {duoMsg.text}
                      </div>
                    )}
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">{t('Email du partenaire')}</label>
                      <input
                        type="email" value={duoEmail}
                        onChange={e => { setDuoEmail(e.target.value); setDuoMsg(null); }}
                        placeholder="email@exemple.com"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-400"
                      />
                      {duoLookupLoading && <p className="text-[10px] text-gray-400 mt-1">{t('Recherche...')}</p>}
                      {duoLookup && (
                        <p className={`text-[10px] mt-1 font-semibold ${duoLookup.found && duoLookup.eligible ? 'text-emerald-600' : 'text-red-500'}`}>
                          {duoLookup.found && duoLookup.eligible ? `✓ ${duoLookup.name}` : !duoLookup.found ? t('Aucun compte trouvé') : t("Pas d'abonnement Premium/Annuel")}
                        </p>
                      )}
                    </div>
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">{t('Coffre')}</label>
                      {duoVaults.length === 0 ? (
                        <p className="text-[11px] text-gray-400 italic">{t('Aucun coffre. Créer')} <a href="/dashboard/coffres" className="text-purple-500 font-semibold">{t('Créer')}</a></p>
                      ) : (
                        <select value={duoVaultId} onChange={e => setDuoVaultId(e.target.value)}
                          className="w-full px-3 py-2 text-xs rounded-lg border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-400">
                          <option value="">{t('Choisir un coffre')}</option>
                          {duoVaults.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
                        </select>
                      )}
                    </div>
                    <button type="submit" disabled={duoLoading || !duoLookup?.eligible}
                      className="w-full py-2.5 bg-gradient-to-r from-purple-600 to-violet-600 text-white font-black rounded-lg text-xs disabled:opacity-40 transition">
                      {duoLoading ? t('Envoi...') : t("Envoyer l'invitation")}
                    </button>
                  </form>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer sidebar */}
        <div className="p-4 border-t border-gray-200 dark:border-gray-700 space-y-2 flex-shrink-0">
          <button onClick={toggleTheme}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white hover:bg-gray-200 dark:hover:bg-gray-600 transition font-semibold text-sm">
            <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {theme === 'light'
                ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                : <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
              }
            </svg>
            <span>{theme === 'light' ? t('Mode Sombre') : t('Mode Clair')}</span>
          </button>
          <button onClick={() => signOut({ callbackUrl: '/' })}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition font-semibold text-sm">
            <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
            <span>{t('Déconnexion')}</span>
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 min-w-0 md:ml-64 transition-all duration-300">
        {/* Top bar */}
        <nav className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 sticky top-0 z-20 shadow-sm">
          <div className="px-4 md:px-8 py-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {/* Hamburger mobile */}
              <button onClick={() => setSidebarOpen(true)}
                className="p-2 rounded-xl bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 transition md:hidden flex-shrink-0">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 6h16M4 12h16M4 18h16" /></svg>
              </button>
              <h1 className="text-xl md:text-3xl font-black text-gray-900 dark:text-white truncate">
                {t('Bonjour')} {userName.split(' ')[0]}
              </h1>
            </div>
            {/* Langue + Devise */}
            <div className="flex items-center gap-1.5">
              <CurrencySelector dropUp={false} />
              <LanguageSelector dropUp={false} />
            </div>

            {/* Notifications */}
            <NotificationBell />

            {/* Paramètres */}
            <Link href="/dashboard/parametres"
              className="p-2 md:p-3 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white rounded-lg transition flex-shrink-0">
              <svg className="w-5 h-5 md:w-6 md:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </Link>
          </div>
        </nav>

        {/* Contenu */}
        <div key={pathname} className="p-4 md:p-8 max-w-7xl mx-auto page-enter">
          {children}
        </div>
      </main>
    </div>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={null}>
      <DashboardLayoutInner>{children}</DashboardLayoutInner>
    </Suspense>
  );
}
