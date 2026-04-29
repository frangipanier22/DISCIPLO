/**
 * GET /api/notifications/stream
 *
 * Endpoint Server-Sent Events (SSE) — connexion temps réel serveur → client.
 * Le client reçoit les nouvelles notifications dès qu'elles apparaissent en base.
 *
 * Protocole SSE :
 *   - Chaque message est une ligne "data: <json>\n\n"
 *   - event: <nom> permet au client de filtrer par type
 *   - Le navigateur reconnecte automatiquement en cas de coupure
 *
 * Sur Vercel : définir maxDuration = 60 (Pro) ou 300 (Enterprise).
 * Sur VPS/Railway : pas de limite, la connexion peut rester ouverte indéfiniment.
 */

import { getServerSession } from 'next-auth';
import { NextRequest } from 'next/server';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { ExtendedSession } from '@/types/index';

// Durée max de la fonction (en secondes). Augmenter sur Vercel Pro si besoin.
export const maxDuration = 60;

// Intervalle de polling interne (ms) — le serveur vérifie la DB toutes les X ms
const POLL_INTERVAL_MS = 3000;
// Intervalle du heartbeat (ms) — keepalive pour éviter que proxys/CDN ferment la connexion
const HEARTBEAT_INTERVAL_MS = 20000;

export async function GET(req: NextRequest) {
  // 1. Authentification — on refuse toute connexion non authentifiée
  const session = (await getServerSession(authOptions)) as ExtendedSession | null;
  if (!session?.user?.id) {
    return new Response('Non autorisé', { status: 401 });
  }

  const userId = session.user.id;

  // 2. Construire le flux SSE via ReadableStream
  let pollTimer: ReturnType<typeof setInterval> | null = null;
  let heartbeatTimer: ReturnType<typeof setInterval> | null = null;

  const stream = new ReadableStream({
    start(controller) {
      const encode = (text: string) => new TextEncoder().encode(text);

      /** Envoie un événement SSE formaté */
      const sendEvent = (eventName: string, payload: unknown) => {
        try {
          const data = JSON.stringify(payload);
          // Format SSE : "event: <name>\ndata: <json>\n\n"
          controller.enqueue(encode(`event: ${eventName}\ndata: ${data}\n\n`));
        } catch {
          // Le contrôleur est fermé — on ignore silencieusement
        }
      };

      /** Envoie un commentaire SSE (keepalive, invisible pour le client JS) */
      const sendHeartbeat = () => {
        try {
          controller.enqueue(encode(': heartbeat\n\n'));
        } catch {
          cleanup();
        }
      };

      const cleanup = () => {
        if (pollTimer) clearInterval(pollTimer);
        if (heartbeatTimer) clearInterval(heartbeatTimer);
        pollTimer = null;
        heartbeatTimer = null;
      };

      // ─── État local : dernière notif vue ───────────────────────────────────
      let lastCheckedAt = new Date();
      // Nombre de non-lus connu — pour ne pusher que les changements
      let knownUnreadCount = -1;

      // ─── Envoi initial : état actuel au chargement ─────────────────────────
      const sendInitial = async () => {
        try {
          const [notifications, unreadCount] = await Promise.all([
            db.notification.findMany({
              where: { userId, type: 'message' },
              orderBy: { createdAt: 'desc' },
              take: 20,
            }),
            db.notification.count({ where: { userId, read: false, type: 'message' } }),
          ]);

          knownUnreadCount = unreadCount;
          lastCheckedAt = new Date();

          sendEvent('init', {
            unreadCount,
            notifications: notifications.map(n => ({
              id: n.id,
              type: n.type,
              title: n.title,
              body: n.body,
              data: n.data ? JSON.parse(n.data) : null,
              read: n.read,
              createdAt: n.createdAt.toISOString(),
            })),
          });
        } catch (err) {
          console.error('[SSE] Erreur sendInitial:', err);
        }
      };

      // ─── Polling DB : cherche les nouvelles notifs depuis lastCheckedAt ────
      const pollForUpdates = async () => {
        try {
          const cutoff = lastCheckedAt;
          lastCheckedAt = new Date();

          const [newNotifications, currentUnreadCount] = await Promise.all([
            db.notification.findMany({
              where: { userId, type: 'message', createdAt: { gt: cutoff } },
              orderBy: { createdAt: 'desc' },
            }),
            db.notification.count({ where: { userId, read: false, type: 'message' } }),
          ]);

          // Nouvelles notifs → push immédiat
          if (newNotifications.length > 0) {
            for (const n of newNotifications) {
              sendEvent('notification', {
                id: n.id,
                type: n.type,
                title: n.title,
                body: n.body,
                data: n.data ? JSON.parse(n.data) : null,
                read: n.read,
                createdAt: n.createdAt.toISOString(),
              });
            }
          }

          // Compteur modifié (ex: marquage "lu" depuis un autre onglet) → push
          if (currentUnreadCount !== knownUnreadCount) {
            knownUnreadCount = currentUnreadCount;
            sendEvent('counts', { unreadCount: currentUnreadCount });
          }
        } catch (err) {
          console.error('[SSE] Erreur pollForUpdates:', err);
        }
      };

      // Démarrage
      sendInitial();
      pollTimer = setInterval(pollForUpdates, POLL_INTERVAL_MS);
      heartbeatTimer = setInterval(sendHeartbeat, HEARTBEAT_INTERVAL_MS);
    },

    cancel() {
      // Le client a fermé la connexion
    },
  });

  // 3. Retourner la réponse SSE avec les headers corrects
  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      // Important sur certains proxys (Nginx, Cloudflare) pour désactiver le buffering
      'X-Accel-Buffering': 'no',
    },
  });
}
