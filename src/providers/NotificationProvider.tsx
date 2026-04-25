'use client';

/**
 * NotificationProvider
 *
 * Gère la connexion SSE, l'état global des notifications et expose
 * le hook useNotifications() à tous les composants du dashboard.
 *
 * Fonctionnalités :
 * - Connexion SSE au chargement (quand l'utilisateur est authentifié)
 * - Reconnexion automatique avec backoff exponentiel (1s → 2s → 4s → … max 30s)
 * - Synchronisation "marqué lu" sur tous les onglets via BroadcastChannel
 * - File d'attente des actions hors-ligne (mark-as-read) rejouées à la reconnexion
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { useSession } from 'next-auth/react';

// ─── Types ────────────────────────────────────────────────────────────────────

export type NotificationType =
  | 'invitation'
  | 'withdraw_request'
  | 'message'
  | 'deposit'
  | 'system';

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  data: Record<string, unknown> | null;
  read: boolean;
  createdAt: string;
}

interface NotificationState {
  notifications: AppNotification[];
  unreadCount: number;
  isConnected: boolean;
  // Actions
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  // Toast queue (géré par ToastNotification)
  toasts: AppNotification[];
  dismissToast: (id: string) => void;
}

// ─── Context ──────────────────────────────────────────────────────────────────

const NotificationContext = createContext<NotificationState>({
  notifications: [],
  unreadCount: 0,
  isConnected: false,
  markAsRead: async () => {},
  markAllAsRead: async () => {},
  toasts: [],
  dismissToast: () => {},
});

export function useNotifications() {
  return useContext(NotificationContext);
}

// ─── Provider ─────────────────────────────────────────────────────────────────

const MAX_BACKOFF_MS = 30_000;
const BASE_BACKOFF_MS = 1_000;

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const { status } = useSession();

  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isConnected, setIsConnected] = useState(false);
  const [toasts, setToasts] = useState<AppNotification[]>([]);

  const esRef = useRef<EventSource | null>(null);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const backoffMs = useRef(BASE_BACKOFF_MS);
  // File d'attente hors-ligne : ids à marquer lus quand la connexion revient
  const offlineQueue = useRef<string[]>([]);
  // BroadcastChannel pour synchroniser "lu" entre les onglets
  const bcRef = useRef<BroadcastChannel | null>(null);

  // ─── Helpers ──────────────────────────────────────────────────────────────

  const addNotification = useCallback((n: AppNotification, isNew: boolean) => {
    setNotifications(prev => {
      // Évite les doublons
      if (prev.some(p => p.id === n.id)) return prev;
      return [n, ...prev];
    });
    if (!n.read) {
      setUnreadCount(c => c + 1);
    }
    // Toast uniquement pour les nouvelles notifs (pas au chargement initial)
    if (isNew) {
      setToasts(prev => [...prev, n]);
    }
  }, []);

  // ─── Connexion SSE ────────────────────────────────────────────────────────

  const connect = useCallback(() => {
    if (esRef.current) {
      esRef.current.close();
      esRef.current = null;
    }

    const es = new EventSource('/api/notifications/stream');
    esRef.current = es;

    es.addEventListener('init', (e: MessageEvent) => {
      const payload = JSON.parse(e.data);
      setNotifications(payload.notifications ?? []);
      setUnreadCount(payload.unreadCount ?? 0);
      setIsConnected(true);
      backoffMs.current = BASE_BACKOFF_MS; // reset backoff

      // Rejouer la file d'attente hors-ligne
      const queue = [...offlineQueue.current];
      offlineQueue.current = [];
      queue.forEach(id => {
        fetch(`/api/notifications/${id}/read`, { method: 'PATCH' }).catch(() => {});
      });
    });

    es.addEventListener('notification', (e: MessageEvent) => {
      const notif: AppNotification = JSON.parse(e.data);
      addNotification(notif, true);
    });

    es.addEventListener('counts', (e: MessageEvent) => {
      const { unreadCount: count } = JSON.parse(e.data);
      setUnreadCount(count);
    });

    es.onerror = () => {
      es.close();
      esRef.current = null;
      setIsConnected(false);

      // Reconnexion avec backoff exponentiel
      const delay = backoffMs.current;
      backoffMs.current = Math.min(backoffMs.current * 2, MAX_BACKOFF_MS);
      reconnectTimer.current = setTimeout(connect, delay);
    };
  }, [addNotification]);

  // ─── Cycle de vie de la connexion ─────────────────────────────────────────

  useEffect(() => {
    if (status !== 'authenticated') return;

    // BroadcastChannel pour synchronisation inter-onglets
    try {
      bcRef.current = new BroadcastChannel('disciplo_notifications');
      bcRef.current.onmessage = (e) => {
        if (e.data?.type === 'read') {
          const { id } = e.data;
          setNotifications(prev =>
            prev.map(n => (n.id === id ? { ...n, read: true } : n))
          );
          setUnreadCount(c => Math.max(0, c - 1));
        }
        if (e.data?.type === 'read_all') {
          setNotifications(prev => prev.map(n => ({ ...n, read: true })));
          setUnreadCount(0);
        }
      };
    } catch {
      // BroadcastChannel non supporté (contexte sécurisé requis)
    }

    connect();

    return () => {
      if (esRef.current) esRef.current.close();
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
      if (bcRef.current) bcRef.current.close();
    };
  }, [status, connect]);

  // ─── Actions ──────────────────────────────────────────────────────────────

  const markAsRead = useCallback(async (id: string) => {
    // Mise à jour optimiste immédiate
    setNotifications(prev =>
      prev.map(n => (n.id === id ? { ...n, read: true } : n))
    );
    setUnreadCount(c => Math.max(0, c - 1));

    // Broadcast vers les autres onglets
    bcRef.current?.postMessage({ type: 'read', id });

    if (!isConnected) {
      offlineQueue.current.push(id);
      return;
    }

    try {
      await fetch(`/api/notifications/${id}/read`, { method: 'PATCH' });
    } catch {
      // Si l'appel échoue, on remet dans la file
      offlineQueue.current.push(id);
    }
  }, [isConnected]);

  const markAllAsRead = useCallback(async () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    setUnreadCount(0);
    bcRef.current?.postMessage({ type: 'read_all' });

    try {
      await fetch('/api/notifications', { method: 'PATCH' });
    } catch {
      console.error('[NotificationProvider] markAllAsRead échoué');
    }
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  return (
    <NotificationContext.Provider
      value={{ notifications, unreadCount, isConnected, markAsRead, markAllAsRead, toasts, dismissToast }}
    >
      {children}
    </NotificationContext.Provider>
  );
}
