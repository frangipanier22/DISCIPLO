'use client';

/**
 * ToastNotification
 *
 * Stack de toasts non-bloquants qui s'affichent en bas à droite.
 * - Slide-in depuis la droite via CSS transition (requestAnimationFrame-friendly)
 * - Auto-disparition après 5 secondes
 * - Barre de progression visuelle
 * - Clic → navigation vers la ressource + marquage lu
 * - Bouton ✕ pour fermer manuellement
 * - Maximum 4 toasts simultanés (les plus anciens disparaissent)
 */

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useNotifications, AppNotification } from '@/providers/NotificationProvider';

const TOAST_DURATION_MS = 5000;
const MAX_TOASTS = 4;

// Couleurs de bordure par type
const BORDER_COLOR: Record<string, string> = {
  invitation:       'border-l-purple-500',
  withdraw_request: 'border-l-orange-500',
  message:          'border-l-blue-500',
  deposit:          'border-l-emerald-500',
  system:           'border-l-gray-400',
};

// ─── Toast individuel ─────────────────────────────────────────────────────────

function Toast({ notif, onDismiss }: { notif: AppNotification; onDismiss: () => void }) {
  const router = useRouter();
  const { markAsRead } = useNotifications();
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(100);
  const startRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Animation d'entrée (slide-in) au montage
  useEffect(() => {
    // Deux frames pour déclencher la transition CSS
    const raf1 = requestAnimationFrame(() => {
      requestAnimationFrame(() => setVisible(true));
    });
    return () => cancelAnimationFrame(raf1);
  }, []);

  // Barre de progression + auto-dismiss
  useEffect(() => {
    startRef.current = performance.now();

    const tick = (now: number) => {
      const elapsed = now - (startRef.current ?? now);
      const remaining = Math.max(0, 100 - (elapsed / TOAST_DURATION_MS) * 100);
      setProgress(remaining);
      if (remaining > 0) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };
    rafRef.current = requestAnimationFrame(tick);

    timerRef.current = setTimeout(() => {
      setVisible(false);
      // Laisser l'animation de sortie se terminer avant de supprimer
      setTimeout(onDismiss, 300);
    }, TOAST_DURATION_MS);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [onDismiss]);

  const handleClick = () => {
    markAsRead(notif.id);
    const url = (notif.data?.url as string) || '/dashboard';
    router.push(url);
    setVisible(false);
    setTimeout(onDismiss, 300);
  };

  const handleClose = (e: React.MouseEvent) => {
    e.stopPropagation();
    setVisible(false);
    setTimeout(onDismiss, 300);
  };

  const borderClass = BORDER_COLOR[notif.type] ?? BORDER_COLOR.system;

  return (
    <div
      role="alert"
      aria-live="polite"
      className={`
        relative w-80 bg-white dark:bg-gray-800
        border border-gray-200 dark:border-gray-700 border-l-4 ${borderClass}
        rounded-xl shadow-2xl overflow-hidden cursor-pointer
        transition-all duration-300 ease-out
        ${visible
          ? 'translate-x-0 opacity-100'
          : 'translate-x-full opacity-0'
        }
      `}
      onClick={handleClick}
    >
      {/* Contenu */}
      <div className="flex items-start gap-3 p-3.5 pr-9">
        <div className="flex-1 min-w-0">
          <p className="text-sm font-black text-gray-900 dark:text-white truncate">
            {notif.title}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 line-clamp-2">
            {notif.body}
          </p>
        </div>
      </div>

      {/* Bouton fermer */}
      <button
        onClick={handleClose}
        className="absolute top-2.5 right-2.5 w-5 h-5 flex items-center justify-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded transition"
        aria-label="Fermer"
      >
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>

      {/* Barre de progression */}
      <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-gray-100 dark:bg-gray-700">
        <div
          className="h-full bg-gradient-to-r from-[#10B981] to-[#FCD34D] transition-none"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}

// ─── Stack de toasts ──────────────────────────────────────────────────────────

export default function ToastStack() {
  const { toasts, dismissToast } = useNotifications();

  // Messages uniquement, limités à MAX_TOASTS simultanés
  const visible = toasts.filter(t => t.type === 'message').slice(-MAX_TOASTS);

  if (visible.length === 0) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-[9999] flex flex-col-reverse gap-2 pointer-events-none"
      aria-label="Notifications"
    >
      {visible.map(notif => (
        <div key={notif.id} className="pointer-events-auto">
          <Toast notif={notif} onDismiss={() => dismissToast(notif.id)} />
        </div>
      ))}
    </div>
  );
}
