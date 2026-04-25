'use client';

import Link from 'next/link';
import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';

export default function RegisterPage() {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
    agreeTerms: false,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [passwordStrength, setPasswordStrength] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    
    if (type === 'checkbox') {
      setFormData(prev => ({ ...prev, [name]: checked }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
      
      // Password strength check
      if (name === 'password') {
        if (value.length < 6) setPasswordStrength('Faible');
        else if (value.length < 10) setPasswordStrength('Moyen');
        else setPasswordStrength('Fort');
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.firstName || !formData.lastName || !formData.email || !formData.password) {
      setError('Veuillez remplir tous les champs');
      return;
    }
    
    if (!formData.email.includes('@')) {
      setError('Email invalide');
      return;
    }
    
    if (formData.password.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères');
      return;
    }
    
    if (formData.password !== formData.confirmPassword) {
      setError('Les mots de passe ne correspondent pas');
      return;
    }
    
    if (!formData.agreeTerms) {
      setError('Vous devez accepter les conditions d\'utilisation');
      return;
    }
    
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: `${formData.firstName} ${formData.lastName}`,
          email: formData.email,
          password: formData.password,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Erreur lors de l\'inscription');
        setLoading(false);
        return;
      }

      // Connecter automatiquement après inscription
      const signInResult = await signIn('credentials', {
        email: formData.email,
        password: formData.password,
        redirect: false,
      });

      setLoading(false);

      if (signInResult?.ok) {
        router.push('/dashboard');
      } else {
        router.push('/login');
      }
    } catch {
      setLoading(false);
      setError('Erreur de connexion au serveur');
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
                  <linearGradient id="dGrad5" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#064E3B"/>
                    <stop offset="40%" stopColor="#10B981"/>
                    <stop offset="100%" stopColor="#86EFAC"/>
                  </linearGradient>
                  <linearGradient id="dSide5" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#065F46"/>
                    <stop offset="100%" stopColor="#022C22"/>
                  </linearGradient>
                  <linearGradient id="dSide5b" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#047857"/>
                    <stop offset="100%" stopColor="#064E3B"/>
                  </linearGradient>
                  <linearGradient id="dBevel5" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#86EFAC" stopOpacity="0.9"/>
                    <stop offset="100%" stopColor="#22C55E" stopOpacity="0"/>
                  </linearGradient>
                  <filter id="dShadow5"><feDropShadow dx="2" dy="5" stdDeviation="3" floodColor="#000" floodOpacity="0.6"/></filter>
                </defs>
                <g filter="url(#dShadow5)">
                  <path d="M32 96 L32 100 C32 101 33 102 34 102 L56 102 C80 102 98 84 98 58 L98 54 C98 30 80 10 56 10 L34 10 C33 10 32 11 32 12 L32 18 L40 12 L56 12 C78 12 94 28 94 52 L94 58 C94 80 78 98 56 98 L40 98 Z" fill="url(#dSide5)"/>
                  <path d="M26 90 L26 96 C26 97 27 98 28 98 L56 98 C78 98 94 80 94 56 L94 52 C94 28 78 10 56 10 L28 10 C27 10 26 11 26 12 L26 18 L36 12 L56 12 C76 12 90 28 90 52 L90 56 C90 78 76 94 56 94 L36 94 Z" fill="url(#dSide5b)"/>
                  <path d="M16 14 C16 10 20 4 26 4 L54 4 C80 4 98 24 98 50 C98 76 80 96 54 96 L26 96 C20 96 16 90 16 86 Z M36 20 L36 80 L54 80 C68 80 78 68 78 50 C78 32 68 20 54 20 Z" fill="url(#dGrad5)"/>
                  <path d="M16 14 C16 10 20 4 26 4 L54 4 C80 4 98 24 98 50" stroke="url(#dBevel5)" strokeWidth="3" fill="none"/>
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
              <h1 className="text-3xl font-bold text-[#1F2937] mb-2">Créez votre compte</h1>
              <p className="text-gray-600">Commencez votre épargne disciplinée dès aujourd'hui</p>
            </div>

            {/* Error Message */}
            {error && (
              <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-600 rounded-lg">
                <p className="text-sm text-red-700 font-medium">{error}</p>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* First Name & Last Name */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-[#1F2937] mb-2">
                    Prénom
                  </label>
                  <input
                    type="text"
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleChange}
                    placeholder="Jean"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-[#10B981] focus:ring-2 focus:ring-[#10B981]/20 transition"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#1F2937] mb-2">
                    Nom
                  </label>
                  <input
                    type="text"
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleChange}
                    placeholder="Dupont"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-[#10B981] focus:ring-2 focus:ring-[#10B981]/20 transition"
                  />
                </div>
              </div>

              {/* Email Input */}
              <div>
                <label className="block text-sm font-semibold text-[#1F2937] mb-2">
                  Email
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="votre@email.com"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-[#10B981] focus:ring-2 focus:ring-[#10B981]/20 transition"
                />
              </div>

              {/* Password Input */}
              <div>
                <label className="block text-sm font-semibold text-[#1F2937] mb-2">
                  Mot de passe
                </label>
                <div className="relative mb-2">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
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
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                    ) : (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                      </svg>
                    )}
                  </button>
                </div>
                {passwordStrength && (
                  <div className="flex items-center gap-2">
                    <div className="flex-1 flex gap-1">
                      <div className={`h-1 flex-1 rounded ${passwordStrength === 'Faible' ? 'bg-red-500' : 'bg-gray-200'}`} />
                      <div className={`h-1 flex-1 rounded ${passwordStrength === 'Moyen' || passwordStrength === 'Fort' ? 'bg-yellow-500' : 'bg-gray-200'}`} />
                      <div className={`h-1 flex-1 rounded ${passwordStrength === 'Fort' ? 'bg-green-500' : 'bg-gray-200'}`} />
                    </div>
                    <span className={`text-xs font-semibold ${passwordStrength === 'Faible' ? 'text-red-500' : passwordStrength === 'Moyen' ? 'text-yellow-500' : 'text-green-500'}`}>
                      {passwordStrength}
                    </span>
                  </div>
                )}
              </div>

              {/* Confirm Password Input */}
              <div>
                <label className="block text-sm font-semibold text-[#1F2937] mb-2">
                  Confirmer mot de passe
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    placeholder="••••••••"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-[#10B981] focus:ring-2 focus:ring-[#10B981]/20 transition pr-12"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#10B981] transition p-1"
                    tabIndex={-1}
                  >
                    {showConfirmPassword ? (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                    ) : (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              {/* Terms Checkbox */}
              <div className="flex items-start gap-3 pt-2">
                <input
                  type="checkbox"
                  name="agreeTerms"
                  checked={formData.agreeTerms}
                  onChange={handleChange}
                  className="w-5 h-5 mt-0.5 rounded border-gray-300 text-[#10B981]"
                  id="terms"
                />
                <label htmlFor="terms" className="text-sm text-gray-600">
                  J'accepte les{' '}
                  <Link href="#" className="text-[#10B981] hover:text-[#059669] transition font-medium">
                    conditions d'utilisation
                  </Link>
                  {' '}et la{' '}
                  <Link href="#" className="text-[#10B981] hover:text-[#059669] transition font-medium">
                    politique de confidentialité
                  </Link>
                </label>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-gradient-to-r from-[#10B981] to-[#FCD34D] text-black font-bold rounded-lg hover:shadow-lg transition shadow-md mt-6 disabled:opacity-50"
              >
                {loading ? 'Création en cours...' : 'Créer mon compte'}
              </button>
            </form>

            {/* Sign In Link */}
            <div className="mt-6 text-center">
              <p className="text-gray-600">
                Vous avez déjà un compte?{' '}
                <Link href="/login" className="font-bold text-[#10B981] hover:text-[#059669] transition">
                  Se connecter
                </Link>
              </p>
            </div>

          </div>
        </div>
      </div>


    </div>
  );
}
