'use client';

import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useState, Suspense } from 'react';

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const success = searchParams.get('success');
  const error = searchParams.get('error');
  const email = searchParams.get('email');
  const emailFailed = searchParams.get('emailFailed') === '1';

  const [resendEmail, setResendEmail] = useState(email || '');
  const [resendLoading, setResendLoading] = useState(false);
  const [resendMessage, setResendMessage] = useState('');

  const handleResend = async () => {
    if (!resendEmail) return;
    setResendLoading(true);
    setResendMessage('');
    try {
      const res = await fetch('/api/auth/resend-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: resendEmail }),
      });
      if (res.ok) {
        setResendMessage('Email envoyé ! Vérifiez votre boîte de réception.');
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

  if (success === 'true') {
    return (
      <div className="text-center">
        <div className="w-20 h-20 bg-gradient-to-br from-[#10B981] to-[#FCD34D] rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg">
          <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h1 className="text-3xl font-black text-[#1F2937] mb-3">Email confirmé !</h1>
        <p className="text-gray-600 mb-8 text-lg">
          Votre compte Disciplo est maintenant actif. Vous pouvez vous connecter.
        </p>
        <Link
          href="/login"
          className="inline-block px-8 py-4 bg-gradient-to-r from-[#10B981] to-[#FCD34D] text-black font-bold rounded-xl hover:shadow-lg transition shadow-md"
        >
          Se connecter
        </Link>
      </div>
    );
  }

  if (error === 'expired') {
    return (
      <div className="text-center">
        <div className="w-20 h-20 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <svg className="w-10 h-10 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <h1 className="text-3xl font-black text-[#1F2937] mb-3">Lien expiré</h1>
        <p className="text-gray-600 mb-8">Le lien de confirmation a expiré (validité 24h). Demandez un nouveau lien.</p>
        <div className="space-y-4">
          <input
            type="email"
            value={resendEmail}
            onChange={(e) => setResendEmail(e.target.value)}
            placeholder="Votre adresse email"
            className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:outline-none focus:border-[#10B981] focus:ring-2 focus:ring-[#10B981]/20"
          />
          <button
            onClick={handleResend}
            disabled={resendLoading || !resendEmail}
            className="w-full py-3 bg-gradient-to-r from-[#10B981] to-[#FCD34D] text-black font-bold rounded-xl hover:shadow-lg transition disabled:opacity-50"
          >
            {resendLoading ? 'Envoi...' : 'Renvoyer le lien'}
          </button>
          {resendMessage && (
            <p className={`text-sm font-semibold ${resendMessage.includes('envoyé') ? 'text-green-600' : 'text-red-600'}`}>
              {resendMessage}
            </p>
          )}
        </div>
      </div>
    );
  }

  if (error === 'invalid' || error === 'server') {
    return (
      <div className="text-center">
        <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <svg className="w-10 h-10 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </div>
        <h1 className="text-3xl font-black text-[#1F2937] mb-3">Lien invalide</h1>
        <p className="text-gray-600 mb-8">Ce lien de confirmation est invalide ou a déjà été utilisé.</p>
        <div className="space-y-4">
          <input
            type="email"
            value={resendEmail}
            onChange={(e) => setResendEmail(e.target.value)}
            placeholder="Votre adresse email"
            className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:outline-none focus:border-[#10B981] focus:ring-2 focus:ring-[#10B981]/20"
          />
          <button
            onClick={handleResend}
            disabled={resendLoading || !resendEmail}
            className="w-full py-3 bg-gradient-to-r from-[#10B981] to-[#FCD34D] text-black font-bold rounded-xl hover:shadow-lg transition disabled:opacity-50"
          >
            {resendLoading ? 'Envoi...' : 'Renvoyer un nouveau lien'}
          </button>
          {resendMessage && (
            <p className={`text-sm font-semibold ${resendMessage.includes('envoyé') ? 'text-green-600' : 'text-red-600'}`}>
              {resendMessage}
            </p>
          )}
        </div>
      </div>
    );
  }

  // Page par défaut : email envoyé, en attente de confirmation
  return (
    <div className="text-center">
      <div className="w-20 h-20 bg-gradient-to-br from-[#10B981]/20 to-[#FCD34D]/20 rounded-full flex items-center justify-center mx-auto mb-6">
        <svg className="w-10 h-10 text-[#10B981]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
        </svg>
      </div>
      <h1 className="text-3xl font-black text-[#1F2937] mb-3">Vérifiez votre email</h1>

      {emailFailed ? (
        <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-500 rounded-lg text-left">
          <p className="text-sm font-bold text-red-700 mb-1">L&apos;email n&apos;a pas pu être envoyé</p>
          <p className="text-xs text-red-600">Problème avec le service email. Cliquez sur &quot;Renvoyer&quot; ci-dessous.</p>
        </div>
      ) : (
        <>
          <p className="text-gray-600 mb-2 text-lg">Un lien de confirmation a été envoyé à :</p>
          {resendEmail && <p className="font-bold text-[#10B981] text-lg mb-4">{resendEmail}</p>}
          <p className="text-gray-500 text-sm mb-8">
            Cliquez sur le lien dans l&apos;email pour activer votre compte.<br />
            Vérifiez aussi vos spams.
          </p>
        </>
      )}

      <div className="space-y-4">
        <p className="text-sm text-gray-500">Vous n'avez pas reçu l'email ?</p>
        {!resendEmail && (
          <input
            type="email"
            value={resendEmail}
            onChange={(e) => setResendEmail(e.target.value)}
            placeholder="Votre adresse email"
            className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:outline-none focus:border-[#10B981] focus:ring-2 focus:ring-[#10B981]/20"
          />
        )}
        <button
          onClick={handleResend}
          disabled={resendLoading || !resendEmail}
          className="w-full py-3 border-2 border-[#10B981] text-[#10B981] font-bold rounded-xl hover:bg-[#10B981]/5 transition disabled:opacity-50"
        >
          {resendLoading ? 'Envoi...' : 'Renvoyer l\'email'}
        </button>
        {resendMessage && (
          <p className={`text-sm font-semibold ${resendMessage.includes('envoyé') ? 'text-green-600' : 'text-red-600'}`}>
            {resendMessage}
          </p>
        )}
      </div>

      <div className="mt-8 pt-6 border-t border-gray-200">
        <Link href="/login" className="text-gray-500 hover:text-[#10B981] transition text-sm">
          Retour à la connexion
        </Link>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <div className="min-h-screen bg-[#FAF8F4] flex items-center justify-center px-6">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2 justify-center">
            <span className="font-bold text-2xl text-[#1F2937]">Disciplo</span>
          </Link>
        </div>
        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-8">
          <Suspense fallback={<div className="text-center py-8"><div className="w-8 h-8 border-4 border-[#10B981] border-t-transparent rounded-full animate-spin mx-auto"></div></div>}>
            <VerifyEmailContent />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
