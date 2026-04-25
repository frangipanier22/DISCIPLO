/**
 * Helper serveur pour créer des notifications persistantes.
 * À utiliser dans les API routes après une action qui doit notifier un utilisateur.
 *
 * Usage :
 *   await createNotification(partnerId, {
 *     type: 'withdraw_request',
 *     title: 'Demande de retrait',
 *     body:  'Paul demande un retrait de 50€',
 *     data:  { url: '/dashboard/messages', vaultId: '...' },
 *   });
 */

import { db } from '@/lib/db';

export type NotificationType =
  | 'invitation'       // Invitation à un coffre duo
  | 'withdraw_request' // Demande de retrait en attente d'approbation
  | 'message'          // Nouveau message dans un coffre duo
  | 'deposit'          // Dépôt effectué par le partenaire
  | 'system';          // Notification système générique

export interface NotificationData {
  type: NotificationType;
  title: string;
  body: string;
  /** Données JSON sérialisables (URL de navigation, IDs métier…) */
  data?: Record<string, unknown>;
}

/**
 * Crée une notification pour un utilisateur donné.
 * Non-bloquant sur les erreurs : ne fait jamais planter la route appelante.
 */
export async function createNotification(
  userId: string,
  payload: NotificationData
): Promise<void> {
  try {
    await db.notification.create({
      data: {
        userId,
        type: payload.type,
        title: payload.title,
        body: payload.body,
        data: payload.data ? JSON.stringify(payload.data) : null,
      },
    });
  } catch (err) {
    // On log mais on ne propage pas — une notif ratée ne doit pas bloquer l'action métier
    console.error('[notifications] Erreur createNotification:', err);
  }
}

/**
 * Retourne le nombre de notifications non lues pour un utilisateur.
 */
export async function getUnreadCount(userId: string): Promise<number> {
  return db.notification.count({ where: { userId, read: false } });
}

/**
 * Retourne les N dernières notifications (lues ou non) pour un utilisateur.
 */
export async function getRecentNotifications(userId: string, limit = 20) {
  const rows = await db.notification.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    take: limit,
  });

  return rows.map(n => ({
    id: n.id,
    type: n.type,
    title: n.title,
    body: n.body,
    data: n.data ? JSON.parse(n.data) : null,
    read: n.read,
    createdAt: n.createdAt.toISOString(),
  }));
}
