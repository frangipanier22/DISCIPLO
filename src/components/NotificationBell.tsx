'use client';

/**
 * NotificationBell
 *
 * Icône cloche dans la topbar avec :
 * - Badge animé affichant le nombre de non-lus (max 99)
 * - Dropdown paresseux avec la liste des notifications récentes
 * - Bouton "Tout marquer comme lu"
 * - Indicateur de connexion SSE (point vert/rouge discret)
 * - Clic sur une notif → navigation + marquage lu
 */

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useNotifications, AppNotification } from '@/providers/NotificationProvider';

// Durée de l'animation de vibration en ms
const RING_DURATION = 800;

// ─── Icônes par type ──────────────────────────────────────────────────────────

const TYPE_META: Record<
  string,
  { color: string; bg: string; icon: React.ReactNode }
> = {
  invitation: {
    color: 'text-purple-600',
    bg: 'bg-purple-100 dark:bg-purple-900/40',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
          d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    ),
  },
  withdraw_request: {
    color: 'text-orange-600',
    bg: 'bg-orange-100 dark:bg-orange-900/40',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
          d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
  message: {
    color: 'text-blue-600',
    bg: 'bg-blue-100 dark:bg-blue-900/40',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
          d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
      </svg>
    ),
  },
  deposit: {
    color: 'text-emerald-600',
    bg: 'bg-emerald-100 dark:bg-emerald-900/40',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
          d="M7 11l5-5m0 0l5 5m-5-5v12" />
      </svg>
    ),
  },
  system: {
    color: 'text-gray-600',
    bg: 'bg-gray-100 dark:bg-gray-700',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
          d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
};

// ─── Formatage de la date relative ───────────────────────────────────────────

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const s = Math.floor(diff / 1000);
  if (s < 60) return "À l'instant";
  const m = Math.floor(s / 60);
  if (m < 60) return `Il y a ${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `Il y a ${h}h`;
  const d = Math.floor(h / 24);
  return `Il y a ${d}j`;
}

// ─── Composant ────────────────────────────────────────────────────────────────

export default function NotificationBell() {
  const router = useRouter();
  const { notifications, isConnected, markAsRead, markAllAsRead } =
    useNotifications();

  // Afficher uniquement les notifications de type message
  const msgNotifications = notifications.filter(n => n.type === 'message');
  const unreadCount = msgNotifications.filter(n => !n.read).length;

  const [open, setOpen] = useState(false);
  const [ringing, setRinging] = useState(false);
  const prevUnreadRef = useRef(unreadCount);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Déclenche la vibration quand unreadCount augmente
  useEffect(() => {
    if (unreadCount > prevUnreadRef.current) {
      setRinging(true);
      const t = setTimeout(() => setRinging(false), RING_DURATION);
      return () => clearTimeout(t);
    }
    prevUnreadRef.current = unreadCount;
  }, [unreadCount]);

  // Fermer le dropdown en cliquant dehors
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  const handleNotifClick = (notif: AppNotification) => {
    markAsRead(notif.id);
    setOpen(false);
    const url = (notif.data?.url as string) || '/dashboard';
    router.push(url);
  };

  const displayCount = Math.min(unreadCount, 99);

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bouton cloche */}
      <button
        onClick={() => setOpen(o => !o)}
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} non lues)` : ''}`}
        className="relative p-2 md:p-3 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white rounded-lg transition flex-shrink-0"
      >
        {/* Icône cloche */}
        <svg
          className="w-5 h-5 md:w-6 md:h-6"
          style={ringing ? { animation: `bell-ring ${RING_DURATION}ms ease-in-out`, transformOrigin: 'top center' } : undefined}
          fill="none" stroke="currentColor" viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
        </svg>

        {/* Badge compteur */}
        {displayCount > 0 && (
          <span
            className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-red-500 text-white text-[10px] font-black rounded-full flex items-center justify-center animate-[badge-pop_0.2s_ease-out]"
            style={{ animation: 'badge-pop 0.2s ease-out' }}
          >
            {displayCount > 9 ? '9+' : displayCount}
          </span>
        )}

        {/* Indicateur de connexion SSE */}
        <span
          className={`absolute bottom-1 right-1 w-2 h-2 rounded-full border border-white dark:border-gray-700 ${
            isConnected ? 'bg-emerald-400' : 'bg-gray-400'
          }`}
          title={isConnected ? 'Connecté en temps réel' : 'Hors ligne — reconnexion…'}
        />
      </button>

      {/* Dropdown */}
      {open && (
        <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 z-50 overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-gray-700">
            <span className="font-black text-sm text-gray-900 dark:text-white">
              Notifications {unreadCount > 0 && (
                <span className="ml-1.5 px-1.5 py-0.5 bg-red-500 text-white text-[10px] font-black rounded-full">
                  {displayCount}
                </span>
              )}
            </span>
            {unreadCount > 0 && (
              <button
                onClick={() => { markAllAsRead(); }}
                className="text-xs text-[#10B981] hover:underline font-semibold"
              >
                Tout lire
              </button>
            )}
          </div>

          {/* Liste */}
          <div className="max-h-80 overflow-y-auto overscroll-contain">
            {msgNotifications.length === 0 ? (
              <div className="py-10 text-center">
                <div className="w-10 h-10 mx-auto mb-2 flex items-center justify-center text-gray-300 dark:text-gray-600">
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" className="w-10 h-10"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>
              </div>
                <p className="text-sm text-gray-500 dark:text-gray-400 font-semibold">
                  Aucun message
                </p>
              </div>
            ) : (
              msgNotifications.map(notif => {
                const meta = TYPE_META[notif.type] ?? TYPE_META.system;
                return (
                  <button
                    key={notif.id}
                    onClick={() => handleNotifClick(notif)}
                    className={`w-full flex items-start gap-3 px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition text-left border-b border-gray-50 dark:border-gray-700/50 last:border-0 ${
                      !notif.read ? 'bg-blue-50/50 dark:bg-blue-950/20' : ''
                    }`}
                  >
                    {/* Icône type */}
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5 ${meta.bg} ${meta.color}`}>
                      {meta.icon}
                    </div>

                    {/* Texte */}
                    <div className="flex-1 min-w-0">
                      <p className={`text-xs font-bold text-gray-900 dark:text-white truncate ${!notif.read ? 'font-black' : ''}`}>
                        {notif.title}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 line-clamp-2">
                        {notif.body}
                      </p>
                      <p className="text-[10px] text-gray-400 mt-1">
                        {relativeTime(notif.createdAt)}
                      </p>
                    </div>

                    {/* Indicateur non-lu */}
                    {!notif.read && (
                      <div className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0 mt-2" />
                    )}
                  </button>
                );
              })
            )}
          </div>

          {/* Footer */}
          <div className="px-4 py-2.5 border-t border-gray-100 dark:border-gray-700">
            <p className="text-[10px] text-gray-400 text-center">
              {isConnected ? '● Temps réel actif' : '○ Reconnexion…'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
