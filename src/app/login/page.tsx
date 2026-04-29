'use client';

import Link from 'next/link';
import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useI18n } from '@/providers/I18nProvider';
import LanguageSelector from '@/components/LanguageSelector';
import CurrencySelector from '@/components/CurrencySelector';

function DisciploLogo() {
  return (
    <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
      style={{ background: 'linear-gradient(135deg,#1a1a1a,#111)', border: '1px solid rgba(16,185,129,0.3)', boxShadow: '0 0 14px rgba(16,185,129,0.2)' }}>
      <svg width="24" height="24" viewBox="0 0 100 100">
        <defs>
          <linearGradient id="lg1l" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#064E3B"/><stop offset="40%" stopColor="#10B981"/><stop offset="100%" stopColor="#86EFAC"/>
          </linearGradient>
          <linearGradient id="lg2l" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#047857"/><stop offset="100%" stopColor="#064E3B"/>
          </linearGradient>
          <linearGradient id="lg3l" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#86EFAC" stopOpacity="0.9"/><stop offset="100%" stopColor="#22C55E" stopOpacity="0"/>
          </linearGradient>
          <filter id="dsl"><feDropShadow dx="1" dy="3" stdDeviation="2" floodColor="#000" floodOpacity="0.5"/></filter>
        </defs>
        <g filter="url(#dsl)">
          <path d="M26 90L26 96C26 97 27 98 28 98L56 98C78 98 94 80 94 56L94 52C94 28 78 10 56 10L28 10C27 10 26 11 26 12L26 18L36 12L56 12C76 12 90 28 90 52L90 56C90 78 76 94 56 94L36 94Z" fill="url(#lg2l)"/>
          <path d="M16 14C16 10 20 4 26 4L54 4C80 4 98 24 98 50C98 76 80 96 54 96L26 96C20 96 16 90 16 86ZM36 20L36 80L54 80C68 80 78 68 78 50C78 32 68 20 54 20Z" fill="url(#lg1l)"/>
          <path d="M16 14C16 10 20 4 26 4L54 4C80 4 98 24 98 50" stroke="url(#lg3l)" strokeWidth="3" fill="none"/>
        </g>
      </svg>
    </div>
  );
}

export default function LoginPage() {
  const { t } = useI18n();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [unverified, setUnverified] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [resendMessage, setResendMessage] = useState('');
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUnverified(false); setResendMessage('');
    if (!email || !password) { setError(t('Veuillez remplir tous les champs')); return; }
    if (!email.includes('@')) { setError(t('Email invalide')); return; }
    setError(''); setLoading(true);
    const result = await signIn('credentials', { email, password, redirect: false });
    setLoading(false);
    if (result?.error) {
      if (result.error === 'EmailNotVerified') { setUnverified(true); return; }
      if (result.error === 'UserNotFound') { setError(t('Aucun compte trouvé avec cet email.')); return; }
      if (result.error === 'InvalidPassword') { setError(t('Mot de passe incorrect.')); return; }
      if (result.error === 'OAuthAccount') { setError(t('Ce compte utilise Google. Connectez-vous via Google.')); return; }
      setError(t('Email ou mot de passe incorrect')); return;
    }
    router.push('/dashboard');
  };

  const handleResend = async () => {
    setResendLoading(true); setResendMessage('');
    try {
      const res = await fetch('/api/auth/resend-verification', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      if (res.ok) setResendMessage(t('Email renvoyé ! Vérifiez votre boîte.'));
      else { const d = await res.json(); setResendMessage(d.error || 'Erreur'); }
    } catch { setResendMessage('Erreur'); }
    setResendLoading(false);
  };

  return (
    <div className="min-h-screen text-white" style={{ background: '#000000' }}>
      {/* Grain */}
      <div className="fixed inset-0 pointer-events-none opacity-[0.022]"
        style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg viewBox=\'0 0 256 256\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'n\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.85\' numOctaves=\'4\' stitchTiles=\'stitch\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23n)\'/%3E%3C/svg%3E")', backgroundSize: '128px' }} />

      {/* Navbar */}
      <nav className="fixed top-0 w-full z-50 px-6 py-4 flex items-center justify-between"
        style={{ background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(20px)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
        <Link href="/" className="flex items-center gap-3">
          <DisciploLogo />
          <span className="font-black text-lg tracking-tight">Disciplo</span>
        </Link>
        <div className="flex items-center gap-1.5">
          <CurrencySelector dropUp={false} />
          <LanguageSelector dropUp={false} />
        </div>
      </nav>

      {/* Contenu */}
      <div className="min-h-screen flex items-center justify-center pt-20 px-4">
        <div className="w-full max-w-md relative">
          {/* Halo vert derrière la carte */}
          <div className="absolute -inset-10 pointer-events-none"
            style={{ background: 'radial-gradient(ellipse, rgba(16,185,129,0.12) 0%, transparent 70%)', filter: 'blur(50px)' }} />

          <div className="relative rounded-2xl p-8"
            style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(0,255,136,0.12)', boxShadow: '0 0 40px rgba(0,255,136,0.05), 0 32px 64px rgba(0,0,0,0.6)', backdropFilter: 'blur(16px)' }}>

            <div className="text-center mb-8">
              <h1 className="text-3xl font-black text-white mb-2">{t('Connexion')}</h1>
              <p className="text-gray-500 text-sm">{t('Bienvenue de retour dans votre coffre')}</p>
            </div>

            {unverified && (
              <div className="mb-5 p-4 rounded-xl" style={{ background: 'rgba(251,146,60,0.08)', border: '1px solid rgba(251,146,60,0.25)' }}>
                <p className="text-sm font-bold text-orange-400 mb-1">{t('Email non confirmé')}</p>
                <p className="text-xs text-orange-300/80 mb-3">{t('Vérifiez votre boîte mail et cliquez sur le lien de confirmation.')}</p>
                <button onClick={handleResend} disabled={resendLoading}
                  className="text-xs font-bold text-orange-400 underline hover:text-orange-300 disabled:opacity-50">
                  {resendLoading ? t('Envoi...') : t('Renvoyer le lien')}
                </button>
                {resendMessage && <p className="text-xs mt-2 text-emerald-400">{resendMessage}</p>}
              </div>
            )}

            {error && (
              <div className="mb-5 p-4 rounded-xl" style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)' }}>
                <p className="text-sm text-red-400">{error}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">{t('Adresse email')}</label>
                <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                  placeholder="vous@email.com" autoComplete="email"
                  className="w-full px-4 py-3 rounded-xl text-white placeholder-gray-600 focus:outline-none focus:ring-1 transition text-sm"
                  style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }}
                  onFocus={e => e.currentTarget.style.borderColor = 'rgba(16,185,129,0.5)'}
                  onBlur={e => e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)'} />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">{t('Mot de passe')}</label>
                <div className="relative">
                  <input type={showPassword ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)}
                    placeholder="••••••••" autoComplete="current-password"
                    className="w-full px-4 py-3 pr-12 rounded-xl text-white placeholder-gray-600 focus:outline-none transition text-sm"
                    style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }}
                    onFocus={e => e.currentTarget.style.borderColor = 'rgba(16,185,129,0.5)'}
                    onBlur={e => e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)'} />
                  <button type="button" tabIndex={-1} onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-emerald-400 transition p-1">
                    {showPassword
                      ? <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
                      : <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"/></svg>}
                  </button>
                </div>
              </div>

              <div className="flex justify-end">
                <Link href="#" className="text-xs text-emerald-500 hover:text-emerald-400 transition font-semibold">{t('Mot de passe oublié ?')}</Link>
              </div>

              <button type="submit" disabled={loading}
                className="w-full py-3.5 font-black rounded-xl text-black transition-all duration-200 disabled:opacity-50"
                style={{ background: 'linear-gradient(135deg, #10B981, #14B8A6)', boxShadow: '0 0 24px rgba(16,185,129,0.4)' }}>
                {loading ? t('Connexion…') : t('Se connecter')}
              </button>
            </form>

            <div className="mt-6 text-center">
              <p className="text-sm text-gray-500">
                {t('Pas encore de compte ?')}{' '}
                <Link href="/register" className="font-bold text-emerald-400 hover:text-emerald-300 transition">{t("S'inscrire")}</Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
