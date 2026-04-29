"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import { useI18n } from '@/providers/I18nProvider';

interface Subscription {
  status: string;
  currentPeriodEnd: string | null;
  currentPeriodStart: string | null;
}

export default function ParametresPage() {
  const { t } = useI18n();
  const { data: session } = useSession();
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
  });

  const [notifications, setNotifications] = useState({
    emailReminders: true,
    pushNotifications: true,
    weeklyReport: true,
    monthlyAnalysis: false,
  });

  const [saveMessage, setSaveMessage] = useState("");
  const [saveError, setSaveError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [subscription, setSubscription] = useState<Subscription | null>(null);

  useEffect(() => {
    if (session?.user) {
      const nameParts = session.user.name?.split(" ") || [""];
      setFormData({
        firstName: nameParts[0] || "",
        lastName: nameParts.slice(1).join(" ") || "",
        email: session.user.email || "",
      });
    }
    const savedNotifs = localStorage.getItem("disciplo_notifications");
    if (savedNotifs) {
      try { setNotifications(JSON.parse(savedNotifs)); } catch {}
    }
  }, [session]);

  useEffect(() => {
    const fetchSubscription = async () => {
      try {
        const res = await fetch('/api/user/subscription');
        if (res.ok) {
          const data = await res.json();
          setSubscription(data.subscription);
        }
      } catch {}
    };
    const fetchVaults = async () => {
      try {
        const res = await fetch('/api/vaults');
        if (res.ok) {
          const data = await res.json();
          setVaults(data.vaults || []);
        }
      } catch {}
    };
    fetchSubscription();
    fetchVaults();
  }, []);

  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwords, setPasswords] = useState({ current: "", new1: "", new2: "" });
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Codes des coffres
  interface VaultBasic { id: string; name: string; lockType: string; }
  interface VaultCode { id: string; name: string; code: string; hasCode: boolean; }
  const [vaults, setVaults] = useState<VaultBasic[]>([]);
  const [codeModal, setCodeModal] = useState<VaultBasic | null>(null);
  const [codeForm, setCodeForm] = useState({ current: "", new1: "", new2: "" });
  const [codeMessage, setCodeMessage] = useState("");
  const [codeError, setCodeError] = useState("");
  const [codeLoading, setCodeLoading] = useState(false);

  // Révéler les codes avec mot de passe du compte
  const [showRevealSection, setShowRevealSection] = useState(false);
  const [revealPassword, setRevealPassword] = useState("");
  const [revealLoading, setRevealLoading] = useState(false);
  const [revealError, setRevealError] = useState("");
  const [revealedCodes, setRevealedCodes] = useState<VaultCode[] | null>(null);
  const [showCodes, setShowCodes] = useState<Record<string, boolean>>({});

  const handleProfileChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSaveProfile = async () => {
    setSaveMessage("");
    setSaveError("");
    setIsSaving(true);
    try {
      const res = await fetch('/api/user/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: formData.firstName,
          lastName: formData.lastName,
          email: formData.email,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSaveError(data.error || 'Erreur lors de la sauvegarde');
      } else {
        localStorage.setItem('disciplo_notifications', JSON.stringify(notifications));
        setSaveMessage('Profil mis à jour avec succès !');
        setTimeout(() => setSaveMessage(''), 3000);
      }
    } catch {
      setSaveError('Erreur de connexion au serveur');
    } finally {
      setIsSaving(false);
    }
  };

  const handleChangePassword = async () => {
    setPasswordMessage("");
    setPasswordError("");
    if (!passwords.current || !passwords.new1 || !passwords.new2) {
      setPasswordError('Veuillez remplir tous les champs');
      return;
    }
    if (passwords.new1 !== passwords.new2) {
      setPasswordError('Les nouveaux mots de passe ne correspondent pas');
      return;
    }
    if (passwords.new1.length < 8) {
      setPasswordError('Le mot de passe doit contenir au moins 8 caractères');
      return;
    }
    setPasswordLoading(true);
    try {
      const res = await fetch('/api/user/password', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword: passwords.current, newPassword: passwords.new1 }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPasswordError(data.error || 'Erreur lors du changement de mot de passe');
      } else {
        setPasswordMessage('Mot de passe modifié avec succès !');
        setPasswords({ current: '', new1: '', new2: '' });
        setTimeout(() => { setShowPasswordModal(false); setPasswordMessage(''); }, 2000);
      }
    } catch {
      setPasswordError('Erreur de connexion au serveur');
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleRevealCodes = async () => {
    setRevealError(""); setRevealLoading(true);
    try {
      const res = await fetch('/api/vaults/codes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: revealPassword }),
      });
      const data = await res.json();
      if (!res.ok) { setRevealError(data.error || 'Erreur'); return; }
      setRevealedCodes(data.codes);
      setRevealPassword("");
    } catch { setRevealError('Erreur de connexion'); }
    finally { setRevealLoading(false); }
  };

  const handleChangeCode = async () => {
    if (!codeModal) return;
    setCodeMessage(""); setCodeError("");
    if (!codeForm.current || !codeForm.new1 || !codeForm.new2) {
      setCodeError("Veuillez remplir tous les champs"); return;
    }
    if (codeForm.new1 !== codeForm.new2) {
      setCodeError("Les nouveaux codes ne correspondent pas"); return;
    }
    if (codeForm.new1.length < 4) {
      setCodeError("Le nouveau code doit contenir au moins 4 caractères"); return;
    }
    setCodeLoading(true);
    try {
      const res = await fetch(`/api/vaults/${codeModal.id}/code`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentCode: codeForm.current, newCode: codeForm.new1 }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCodeError(data.error || "Erreur lors du changement de code");
      } else {
        setCodeMessage("Code modifié avec succès !");
        setCodeForm({ current: "", new1: "", new2: "" });
        setTimeout(() => { setCodeModal(null); setCodeMessage(""); }, 2000);
      }
    } catch {
      setCodeError("Erreur de connexion au serveur");
    } finally {
      setCodeLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    try {
      const res = await fetch('/api/user', { method: 'DELETE' });
      if (res.ok) {
        await signOut({ callbackUrl: '/' });
      }
    } catch {
      setDeleting(false);
    }
  };

  const toggleNotification = (key: keyof typeof notifications) => {
    setNotifications(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const isSubscriptionActive = subscription?.status === 'active';
  const renewalDate = subscription?.currentPeriodEnd
    ? new Date(subscription.currentPeriodEnd).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
    : null;

  return (
    <div className="max-w-5xl space-y-10">
      <div>
        <h1 className="text-2xl md:text-4xl font-black text-gray-900 dark:text-white">{t('Paramètres')}</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-2 text-sm md:text-lg">Gérez votre profil et vos préférences</p>
      </div>

      {/* Profile Section */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-5 md:p-10 shadow-card dark:shadow-card-dark hover:shadow-card-hover dark:hover:shadow-card-hover-dark transition-all">
        <h2 className="text-xl md:text-3xl font-black text-gray-900 dark:text-white mb-5 md:mb-8">{t('Mon profil')}</h2>

        <div className="space-y-5 md:space-y-8">
          <div className="flex items-center gap-4 md:gap-8 pb-5 md:pb-8 border-b-2 border-gray-200 dark:border-gray-700">
            <div className="w-16 h-16 md:w-24 md:h-24 bg-gradient-to-br from-[#10B981] to-[#FCD34D] rounded-2xl flex items-center justify-center text-white text-2xl md:text-4xl font-black shadow-lg flex-shrink-0">
              {formData.firstName[0]}{formData.lastName[0]}
            </div>
            <div className="min-w-0">
              <h3 className="text-lg md:text-2xl font-black text-gray-900 dark:text-white truncate">{formData.firstName} {formData.lastName}</h3>
              <p className="text-gray-600 dark:text-gray-400 text-sm md:text-lg mt-1 truncate">{formData.email}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-8">
            <div>
              <label className="block text-sm font-black text-gray-900 dark:text-white mb-3 uppercase tracking-wider">{t('Prénom')}</label>
              <input
                type="text"
                value={formData.firstName}
                onChange={(e) => handleProfileChange('firstName', e.target.value)}
                className="w-full px-4 md:px-6 py-3 md:py-4 border-2 border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:border-[#10B981] dark:focus:border-[#10B981] focus:ring-2 focus:ring-[#10B981]/20 dark:bg-gray-700 dark:text-white font-semibold transition-all text-base md:text-lg shadow-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-black text-gray-900 dark:text-white mb-3 uppercase tracking-wider">{t('Nom')}</label>
              <input
                type="text"
                value={formData.lastName}
                onChange={(e) => handleProfileChange('lastName', e.target.value)}
                className="w-full px-4 md:px-6 py-3 md:py-4 border-2 border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:border-[#10B981] dark:focus:border-[#10B981] focus:ring-2 focus:ring-[#10B981]/20 dark:bg-gray-700 dark:text-white font-semibold transition-all text-base md:text-lg shadow-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-black text-gray-900 dark:text-white mb-3 uppercase tracking-wider">{t('Email')}</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => handleProfileChange('email', e.target.value)}
                className="w-full px-4 md:px-6 py-3 md:py-4 border-2 border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:border-[#10B981] dark:focus:border-[#10B981] focus:ring-2 focus:ring-[#10B981]/20 dark:bg-gray-700 dark:text-white font-semibold transition-all text-base md:text-lg shadow-sm"
              />
            </div>
          </div>

          {saveMessage && (
            <div className="p-6 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-950 dark:to-emerald-950 border-2 border-green-300 dark:border-green-700 rounded-xl">
              <p className="text-lg font-black text-green-700 dark:text-green-300">{saveMessage}</p>
            </div>
          )}
          {saveError && (
            <div className="p-6 bg-red-50 dark:bg-red-950 border-2 border-red-300 dark:border-red-700 rounded-xl">
              <p className="text-lg font-black text-red-700 dark:text-red-300">{saveError}</p>
            </div>
          )}

          <button
            onClick={handleSaveProfile}
            disabled={isSaving}
            className="w-full px-8 py-4 bg-gradient-to-r from-[#10B981] to-[#FCD34D] text-black font-black rounded-xl hover:shadow-intense dark:hover:shadow-intense-dark transition-all shadow-lg transform hover:scale-105 uppercase tracking-wider text-lg disabled:opacity-60 disabled:cursor-not-allowed disabled:transform-none"
          >
            {isSaving ? (
              <span className="flex items-center justify-center gap-3">
                <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                {t('Enregistrement...')}
              </span>
            ) : t('Enregistrer les modifications')}
          </button>
        </div>
      </div>

      {/* Notifications Section */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-5 md:p-10 shadow-card dark:shadow-card-dark hover:shadow-card-hover dark:hover:shadow-card-hover-dark transition-all">
        <h2 className="text-xl md:text-3xl font-black text-gray-900 dark:text-white mb-5 md:mb-8">{t('Notifications')}</h2>
        <div className="space-y-4">
          {[
            { key: 'weeklyReport', label: 'Rapport hebdomadaire', desc: 'Résumé de votre épargne chaque semaine' },
            { key: 'monthlyAnalysis', label: 'Analyse mensuelle', desc: 'Statistiques détaillées chaque mois' },
          ].map((item) => (
            <div key={item.key} className="p-6 border-2 border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/50 rounded-xl hover:border-[#10B981] dark:hover:border-[#10B981] transition-all">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-black text-gray-900 dark:text-white text-lg">{item.label}</p>
                  <p className="text-gray-600 dark:text-gray-400 text-sm">{item.desc}</p>
                </div>
                <label className="flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={notifications[item.key as keyof typeof notifications]}
                    onChange={() => toggleNotification(item.key as keyof typeof notifications)}
                    className="w-6 h-6 text-[#10B981] rounded-lg cursor-pointer accent-[#10B981]"
                  />
                </label>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Sécurité Section */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-5 md:p-10 shadow-card dark:shadow-card-dark hover:shadow-card-hover dark:hover:shadow-card-hover-dark transition-all">
        <h2 className="text-xl md:text-3xl font-black text-gray-900 dark:text-white mb-5 md:mb-8">{t('Sécurité')}</h2>
        <div className="space-y-4 md:space-y-6">
          <div className="p-4 md:p-6 border-2 border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/50 rounded-xl flex items-center justify-between gap-3">
            <div>
              <p className="font-black text-gray-900 dark:text-white text-base md:text-lg">Mot de passe</p>
              <p className="text-gray-600 dark:text-gray-400 text-sm">Modifiez votre mot de passe de connexion</p>
            </div>
            <button
              onClick={() => setShowPasswordModal(true)}
              className="px-4 md:px-6 py-2 md:py-3 bg-gradient-to-r from-[#10B981] to-[#059669] text-white font-black rounded-xl hover:shadow-lg transition-all shadow-md uppercase tracking-wider text-xs md:text-sm flex-shrink-0"
            >
              {t('Modifier')}
            </button>
          </div>

          <div className="p-4 md:p-6 border-2 border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/50 rounded-xl flex items-center justify-between gap-3">
            <div>
              <p className="font-black text-gray-900 dark:text-white text-lg">Authentification à deux facteurs</p>
              <p className="text-gray-600 dark:text-gray-400 text-sm">Ajoutez une couche de sécurité supplémentaire</p>
            </div>
            <span className="px-4 py-2 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400 font-black rounded-lg text-sm">Bientôt</span>
          </div>
        </div>
      </div>

      {/* Codes des coffres Section */}
      {vaults.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-5 md:p-10 shadow-card dark:shadow-card-dark hover:shadow-card-hover dark:hover:shadow-card-hover-dark transition-all">
          <h2 className="text-xl md:text-3xl font-black text-gray-900 dark:text-white mb-2 md:mb-4">{t('Codes de déverrouillage')}</h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm mb-6">Consultez ou modifiez le code secret de chacun de vos coffres.</p>

          {/* Révéler les codes */}
          {!revealedCodes ? (
            <div className="mb-6 p-5 bg-gray-50 dark:bg-gray-700/40 rounded-xl border border-gray-200 dark:border-gray-600">
              <p className="text-sm font-black text-gray-800 dark:text-white mb-1">Voir mes codes</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">Entrez votre mot de passe Disciplo pour afficher les codes de vos coffres.</p>
              <div className="flex gap-3">
                <input
                  type="password"
                  value={revealPassword}
                  onChange={e => { setRevealPassword(e.target.value); setRevealError(""); }}
                  onKeyDown={e => e.key === 'Enter' && handleRevealCodes()}
                  placeholder="Votre mot de passe"
                  className="flex-1 px-4 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:border-[#10B981] dark:bg-gray-700 dark:text-white font-semibold text-sm transition-all"
                />
                <button
                  onClick={handleRevealCodes}
                  disabled={!revealPassword || revealLoading}
                  className="px-5 py-3 bg-gradient-to-r from-[#10B981] to-[#059669] text-white font-black rounded-xl hover:shadow-lg transition-all shadow-md text-sm disabled:opacity-50"
                >
                  {revealLoading ? '...' : 'Afficher'}
                </button>
              </div>
              {revealError && <p className="text-sm font-bold text-red-500 mt-2">{revealError}</p>}
            </div>
          ) : (
            <div className="mb-6 p-4 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-700 rounded-xl">
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm font-black text-emerald-700 dark:text-emerald-400">Codes déchiffrés</p>
                <button onClick={() => { setRevealedCodes(null); setShowCodes({}); }} className="text-xs text-gray-500 hover:text-gray-700 font-semibold">Masquer</button>
              </div>
              <div className="space-y-2">
                {revealedCodes.map(vc => (
                  <div key={vc.id} className="flex items-center justify-between bg-white dark:bg-gray-800 rounded-lg px-4 py-2.5 gap-3">
                    <span className="font-bold text-gray-800 dark:text-white text-sm truncate">{vc.name}</span>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {vc.hasCode ? (
                        <>
                          <span className="font-mono font-black text-sm text-gray-900 dark:text-white">
                            {showCodes[vc.id] ? vc.code : '••••••'}
                          </span>
                          <button onClick={() => setShowCodes(s => ({ ...s, [vc.id]: !s[vc.id] }))} className="text-gray-400 hover:text-gray-600">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              {showCodes[vc.id]
                                ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                                : <><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></>
                              }
                            </svg>
                          </button>
                        </>
                      ) : (
                        <span className="text-xs text-gray-400 italic">Code ancien (non récupérable)</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Modifier les codes */}
          <div className="space-y-3">
            {vaults.map(v => (
              <div key={v.id} className="p-4 border-2 border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/50 rounded-xl flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-yellow-100 dark:bg-yellow-900/30 flex items-center justify-center flex-shrink-0">
                    <svg className="w-4 h-4 text-yellow-500" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zM9 8V6c0-1.66 1.34-3 3-3s3 1.34 3 3v2H9z" />
                    </svg>
                  </div>
                  <p className="font-black text-gray-900 dark:text-white truncate">{v.name}</p>
                </div>
                <button
                  onClick={() => { setCodeModal(v); setCodeForm({ current: "", new1: "", new2: "" }); setCodeError(""); setCodeMessage(""); }}
                  className="px-4 py-2 border-2 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 font-black rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 transition-all text-xs flex-shrink-0"
                >
                  {t('Changer le code')}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Subscription Section */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-5 md:p-10 shadow-card dark:shadow-card-dark hover:shadow-card-hover dark:hover:shadow-card-hover-dark transition-all">
        <h2 className="text-xl md:text-3xl font-black text-gray-900 dark:text-white mb-5 md:mb-8">{t('Abonnement')}</h2>
        <div className="space-y-5 md:space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-8 pb-5 md:pb-8 border-b-2 border-gray-200 dark:border-gray-700">
            <div className="p-6 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-2 font-bold uppercase">Statut</p>
              <div className="flex items-center gap-3">
                <div className={`w-4 h-4 rounded-full shadow-lg ${isSubscriptionActive ? 'bg-green-500 animate-pulse' : 'bg-gray-400'}`} />
                <p className="font-black text-gray-900 dark:text-white text-xl">
                  {isSubscriptionActive ? 'Actif' : 'Inactif'}
                </p>
              </div>
            </div>
            <div className="p-6 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-2 font-bold uppercase">Renouvellement</p>
              <p className="font-black text-gray-900 dark:text-white text-xl">
                {renewalDate || '—'}
              </p>
            </div>
          </div>

          {isSubscriptionActive ? (
            <div>
              <h3 className="font-black text-gray-900 dark:text-white mb-6 text-xl">Votre plan</h3>
              <div className="bg-gradient-to-br from-[#10B981] via-[#059669] to-[#047857] dark:from-[#065F46] dark:via-[#064E3B] dark:to-[#022C22] rounded-2xl p-5 md:p-10 text-white shadow-lg">
                <div className="flex justify-between items-start mb-5 md:mb-8">
                  <div>
                    <p className="text-sm opacity-90 font-bold">ABONNEMENT ACTIF</p>
                    <p className="text-3xl md:text-5xl font-black mt-2 md:mt-3">Disciplo</p>
                  </div>
                  <span className="bg-white/30 px-6 py-3 rounded-xl text-sm font-black backdrop-blur-sm border border-white/20">Actif</span>
                </div>
                <ul className="space-y-3 text-lg font-semibold opacity-95">
                  <li>Coffres illimités</li>
                  <li>Pénalité personnalisable</li>
                  <li>Convertisseur de devises</li>
                  <li>Statistiques complètes</li>
                </ul>
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-gray-500 dark:text-gray-400 mb-4">Aucun abonnement actif</p>
              <Link href="/dashboard/abonnement" className="inline-block px-8 py-4 bg-gradient-to-r from-[#10B981] to-[#FCD34D] text-black font-black rounded-xl hover:shadow-lg transition-all shadow-lg">
                {t('Choisir un abonnement')}
              </Link>
            </div>
          )}

          <div className="flex gap-4 flex-wrap">
            <Link href="/dashboard/abonnement" className="flex-1 min-w-[200px] px-8 py-4 bg-gradient-to-r from-[#EC4899] to-[#DB1865] text-white font-black rounded-xl hover:shadow-lg transition-all shadow-md transform hover:scale-105 uppercase tracking-wider text-center">
              {t("Gérer l'abonnement")}
            </Link>
          </div>
        </div>
      </div>

      {/* Supprimer mon compte */}
      <div className="flex justify-center">
        <button
          onClick={() => setShowDeleteConfirm(true)}
          className="px-8 py-4 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white font-black rounded-xl hover:shadow-lg transition-all shadow-lg transform hover:scale-105 uppercase tracking-wider text-lg"
        >
          {t('Supprimer mon compte')}
        </button>
      </div>

      {/* Password Change Modal */}
      {showPasswordModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center z-50 p-0 sm:p-4">
          <div className="bg-white dark:bg-gray-800 rounded-t-2xl sm:rounded-2xl p-5 md:p-8 w-full max-w-md shadow-2xl border border-gray-200 dark:border-gray-700">
            <h3 className="text-xl md:text-2xl font-black text-gray-900 dark:text-white mb-5 md:mb-6">{t('Modifier le mot de passe')}</h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-black text-gray-900 dark:text-white mb-2 uppercase tracking-wider">{t('Mot de passe actuel')}</label>
                <input
                  type="password"
                  value={passwords.current}
                  onChange={(e) => setPasswords({ ...passwords, current: e.target.value })}
                  className="w-full px-5 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:border-[#10B981] dark:focus:border-[#10B981] focus:ring-2 focus:ring-[#10B981]/20 dark:bg-gray-700 dark:text-white font-semibold transition-all"
                />
              </div>
              <div>
                <label className="block text-sm font-black text-gray-900 dark:text-white mb-2 uppercase tracking-wider">{t('Nouveau mot de passe')}</label>
                <input
                  type="password"
                  value={passwords.new1}
                  onChange={(e) => setPasswords({ ...passwords, new1: e.target.value })}
                  className="w-full px-5 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:border-[#10B981] dark:focus:border-[#10B981] focus:ring-2 focus:ring-[#10B981]/20 dark:bg-gray-700 dark:text-white font-semibold transition-all"
                />
              </div>
              <div>
                <label className="block text-sm font-black text-gray-900 dark:text-white mb-2 uppercase tracking-wider">{t('Confirmer le mot de passe')}</label>
                <input
                  type="password"
                  value={passwords.new2}
                  onChange={(e) => setPasswords({ ...passwords, new2: e.target.value })}
                  className="w-full px-5 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:border-[#10B981] dark:focus:border-[#10B981] focus:ring-2 focus:ring-[#10B981]/20 dark:bg-gray-700 dark:text-white font-semibold transition-all"
                />
              </div>

              {passwordMessage && (
                <p className="text-sm font-bold text-green-500">{passwordMessage}</p>
              )}
              {passwordError && (
                <p className="text-sm font-bold text-red-500">{passwordError}</p>
              )}
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => { setShowPasswordModal(false); setPasswordMessage(''); setPasswordError(''); setPasswords({ current: '', new1: '', new2: '' }); }}
                className="flex-1 px-6 py-3 border-2 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 font-black rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 transition-all uppercase tracking-wider"
              >
                {t('Annuler')}
              </button>
              <button
                onClick={handleChangePassword}
                disabled={passwordLoading}
                className="flex-1 px-6 py-3 bg-gradient-to-r from-[#10B981] to-[#059669] text-white font-black rounded-xl hover:shadow-lg transition-all shadow-md uppercase tracking-wider disabled:opacity-50"
              >
                {passwordLoading ? t('En cours...') : t('Confirmer')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Code Change Modal */}
      {codeModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center z-50 p-0 sm:p-4">
          <div className="bg-white dark:bg-gray-800 rounded-t-2xl sm:rounded-2xl p-5 md:p-8 w-full max-w-md shadow-2xl border border-gray-200 dark:border-gray-700">
            <h3 className="text-xl md:text-2xl font-black text-gray-900 dark:text-white mb-1">{t('Modifier le code')}</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-5">Coffre : <strong>{codeModal.name}</strong></p>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-black text-gray-900 dark:text-white mb-2 uppercase tracking-wider">Code actuel</label>
                <input
                  type="password"
                  value={codeForm.current}
                  onChange={(e) => setCodeForm({ ...codeForm, current: e.target.value })}
                  placeholder="Votre code actuel"
                  className="w-full px-5 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:border-[#10B981] dark:focus:border-[#10B981] focus:ring-2 focus:ring-[#10B981]/20 dark:bg-gray-700 dark:text-white font-semibold transition-all"
                />
              </div>
              <div>
                <label className="block text-sm font-black text-gray-900 dark:text-white mb-2 uppercase tracking-wider">Nouveau code</label>
                <input
                  type="password"
                  value={codeForm.new1}
                  onChange={(e) => setCodeForm({ ...codeForm, new1: e.target.value })}
                  placeholder="Nouveau code (min. 4 caractères)"
                  className="w-full px-5 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:border-[#10B981] dark:focus:border-[#10B981] focus:ring-2 focus:ring-[#10B981]/20 dark:bg-gray-700 dark:text-white font-semibold transition-all"
                />
              </div>
              <div>
                <label className="block text-sm font-black text-gray-900 dark:text-white mb-2 uppercase tracking-wider">Confirmer le nouveau code</label>
                <input
                  type="password"
                  value={codeForm.new2}
                  onChange={(e) => setCodeForm({ ...codeForm, new2: e.target.value })}
                  placeholder="Répétez le nouveau code"
                  className="w-full px-5 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:border-[#10B981] dark:focus:border-[#10B981] focus:ring-2 focus:ring-[#10B981]/20 dark:bg-gray-700 dark:text-white font-semibold transition-all"
                />
              </div>
              {codeMessage && <p className="text-sm font-bold text-green-500">{codeMessage}</p>}
              {codeError && <p className="text-sm font-bold text-red-500">{codeError}</p>}
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => { setCodeModal(null); setCodeForm({ current: "", new1: "", new2: "" }); setCodeError(""); setCodeMessage(""); }}
                className="flex-1 px-6 py-3 border-2 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 font-black rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 transition-all uppercase tracking-wider"
              >
                {t('Annuler')}
              </button>
              <button
                onClick={handleChangeCode}
                disabled={codeLoading}
                className="flex-1 px-6 py-3 bg-gradient-to-r from-[#10B981] to-[#059669] text-white font-black rounded-xl hover:shadow-lg transition-all shadow-md uppercase tracking-wider disabled:opacity-50"
              >
                {codeLoading ? t('En cours...') : t('Confirmer')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Account Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center z-50 p-0 sm:p-4">
          <div className="bg-white dark:bg-gray-800 rounded-t-2xl sm:rounded-2xl p-5 md:p-8 w-full max-w-md shadow-2xl border border-gray-200 dark:border-gray-700">
            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
              </div>
              <h3 className="text-2xl font-black text-gray-900 dark:text-white">{t('Êtes-vous sûr ?')}</h3>
              <p className="text-gray-600 dark:text-gray-400 mt-3">Cette action est <span className="font-black text-red-500">irréversible</span>. Toutes vos données, coffres et historique seront supprimés définitivement.</p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                disabled={deleting}
                className="flex-1 px-6 py-3 border-2 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 font-black rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 transition-all uppercase tracking-wider"
              >
                {t('Annuler')}
              </button>
              <button
                onClick={handleDeleteAccount}
                disabled={deleting}
                className="flex-1 px-6 py-3 bg-gradient-to-r from-red-600 to-red-700 text-white font-black rounded-xl hover:shadow-lg transition-all shadow-md uppercase tracking-wider disabled:opacity-50"
              >
                {deleting ? t('Suppression...') : t('Supprimer')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
