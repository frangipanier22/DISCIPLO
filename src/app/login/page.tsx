'use client';

import Link from 'next/link';
import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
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
    setUnverified(false);
    setResendMessage('');

    if (!email || !password) {
      setError('Veuillez remplir tous les champs');
      return;
    }

    if (!email.includes('@')) {
      setError('Email invalide');
      return;
    }

    setError('');
    setLoading(true);

    const result = await signIn('credentials', {
      email,
      password,
      redirect: false,
    });

    setLoading(false);

    if (result?.error) {
      if (result.error === 'EmailNotVerified') {
        setUnverified(true);
        return;
      }
      if (result.error === 'UserNotFound') {
        setError('Aucun compte trouvé avec cet email. Créez un compte d\'abord.');
        return;
      }
      if (result.error === 'InvalidPassword') {
        setError('Mot de passe incorrect.');
        return;
      }
      if (result.error === 'OAuthAccount') {
        setError('Ce compte a été créé via Google. Utilisez le bouton "Continuer avec Google" pour vous connecter.');
        return;
      }
      setError('Email ou mot de passe incorrect');
      return;
    }

    router.push('/dashboard');
  };

  const handleResendVerification = async () => {
    setResendLoading(true);
    setResendMessage('');
    try {
      const res = await fetch('/api/auth/resend-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      if (res.ok) {
        setResendMessage('Email de confirmation renvoyé ! Vérifiez votre boîte mail.');
      } else {
        const data = await res.json();
        setResendMessage(data.error || 'Erreur lors de l\'envoi');
      }
    } catch {
      setResendMessage('Erreur de connexion');
    } finally {
      setResendLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F4]">
      {/* Navbar */}
      <nav className="fixed top-0 w-full bg-[#FAF8F4]/80 backdrop-blur-md z-50 border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-10 h-10 bg-gradient-to-br from-gray-600 to-gray-700 rounded-xl flex items-center justify-center" style={{ boxShadow: '0 6px 14px rgba(0,0,0,0.4), inset 0 1px 2px rgba(255,255,255,0.15)' }}>
              <svg width="24" height="24" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <linearGradient id="dGrad4" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#064E3B"/>
                    <stop offset="40%" stopColor="#10B981"/>
                    <stop offset="100%" stopColor="#86EFAC"/>
                  </linearGradient>
                  <linearGradient id="dSide4" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#065F46"/>
                    <stop offset="100%" stopColor="#022C22"/>
                  </linearGradient>
                  <linearGradient id="dSide4b" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#047857"/>
                    <stop offset="100%" stopColor="#064E3B"/>
                  </linearGradient>
                  <linearGradient id="dBevel4" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#86EFAC" stopOpacity="0.9"/>
                    <stop offset="100%" stopColor="#22C55E" stopOpacity="0"/>
                  </linearGradient>
                  <filter id="dShadow4"><feDropShadow dx="2" dy="5" stdDeviation="3" floodColor="#000" floodOpacity="0.6"/></filter>
                </defs>
                <g filter="url(#dShadow4)">
                  <path d="M32 96 L32 100 C32 101 33 102 34 102 L56 102 C80 102 98 84 98 58 L98 54 C98 30 80 10 56 10 L34 10 C33 10 32 11 32 12 L32 18 L40 12 L56 12 C78 12 94 28 94 52 L94 58 C94 80 78 98 56 98 L40 98 Z" fill="url(#dSide4)"/>
                  <path d="M26 90 L26 96 C26 97 27 98 28 98 L56 98 C78 98 94 80 94 56 L94 52 C94 28 78 10 56 10 L28 10 C27 10 26 11 26 12 L26 18 L36 12 L56 12 C76 12 90 28 90 52 L90 56 C90 78 76 94 56 94 L36 94 Z" fill="url(#dSide4b)"/>
                  <path d="M16 14 C16 10 20 4 26 4 L54 4 C80 4 98 24 98 50 C98 76 80 96 54 96 L26 96 C20 96 16 90 16 86 Z M36 20 L36 80 L54 80 C68 80 78 68 78 50 C78 32 68 20 54 20 Z" fill="url(#dGrad4)"/>
                  <path d="M16 14 C16 10 20 4 26 4 L54 4 C80 4 98 24 98 50" stroke="url(#dBevel4)" strokeWidth="3" fill="none"/>
                  <path d="M36 20 L54 20 C68 20 78 32 78 50" stroke="rgba(0,0,0,0.2)" strokeWidth="1.5" fill="none"/>
                </g>
              </svg>
            </div>
            <span className="font-bold text-xl text-[#1F2937]">Disciplo</span>
          </Link>
        </div>
      </nav>

      {/* Main Content */}
      <div className="min-h-screen flex items-center justify-center pt-20 px-4 md:px-6">
        <div className="w-full max-w-md">
          <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-5 md:p-8">
            {/* Header */}
            <div className="text-center mb-8">
              <h1 className="text-3xl font-bold text-[#1F2937] mb-2">Connexion</h1>
              <p className="text-gray-600">Bienvenue de retour dans votre coffre</p>
            </div>

            {/* Email non vérifié */}
            {unverified && (
              <div className="mb-6 p-4 bg-orange-50 border-l-4 border-orange-500 rounded-lg">
                <p className="text-sm text-orange-700 font-bold mb-2">Email non confirmé</p>
                <p className="text-sm text-orange-600 mb-3">Veuillez vérifier votre boîte mail et cliquer sur le lien de confirmation.</p>
                <button
                  onClick={handleResendVerification}
                  disabled={resendLoading}
                  className="text-sm font-bold text-orange-700 underline hover:text-orange-900 disabled:opacity-50"
                >
                  {resendLoading ? 'Envoi...' : 'Renvoyer l\'email de confirmation'}
                </button>
                {resendMessage && (
                  <p className={`text-xs mt-2 font-semibold ${resendMessage.includes('renvoyé') ? 'text-green-600' : 'text-red-600'}`}>
                    {resendMessage}
                  </p>
                )}
              </div>
            )}

            {/* Error Message */}
            {error && (
              <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-600 rounded-lg">
                <p className="text-sm text-red-700 font-medium">{error}</p>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Email Input */}
              <div>
                <label className="block text-sm font-semibold text-[#1F2937] mb-2">
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="votre@email.com"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-[#10B981] focus:ring-2 focus:ring-[#10B981]/20 transition"
                />
              </div>

              {/* Password Input */}
              <div>
                <label className="block text-sm font-semibold text-[#1F2937] mb-2">
                  Mot de passe
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-[#10B981] focus:ring-2 focus:ring-[#10B981]/20 transition pr-12"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#10B981] transition p-1"
                    tabIndex={-1}
                  >
                    {showPassword ? (
                      /* Oeil ouvert */
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                    ) : (
                      /* Oeil barré */
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              {/* Forgot Password */}
              <div className="flex justify-end">
                <Link href="#" className="text-sm text-[#10B981] hover:text-[#FBBF24] transition font-medium">
                  Mot de passe oublié ?
                </Link>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-gradient-to-r from-[#10B981] to-[#FCD34D] text-black font-bold rounded-lg hover:shadow-lg transition shadow-md disabled:opacity-50"
              >
                {loading ? 'Connexion en cours...' : 'Se connecter'}
              </button>
            </form>

            {/* Sign Up Link */}
            <div className="mt-6 text-center">
              <p className="text-gray-600">
                Pas encore de compte?{' '}
                <Link href="/register" className="font-bold text-[#10B981] hover:text-[#FCD34D] transition">
                  S&apos;inscrire
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
