/**
 * GET  /api/notifications         → liste paginée des notifications + compteurs sidebar
 * PATCH /api/notifications        → marquer TOUTES les notifications comme lues
 */

import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { ExtendedSession } from '@/types/index';

// ─── GET ──────────────────────────────────────────────────────────────────────
export async function GET(req: NextRequest) {
  try {
    const session = (await getServerSession(authOptions)) as ExtendedSession | null;
    if (!session?.user?.id || !session.user.email) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }

    const userId = session.user.id;
    const { searchParams } = new URL(req.url);

    // Pagination
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '20'), 50);
    const cursor = searchParams.get('cursor') ?? undefined;

    // Compteurs sidebar (compatibilité avec l'ancien polling)
    const sinceParam = searchParams.get('since');
    const since = sinceParam
      ? new Date(parseInt(sinceParam))
      : new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const [
      notifications,
      unreadCount,
      pendingInvitationsCount,
      duoVaults,
    ] = await Promise.all([
      db.notification.findMany({
        where: { userId, ...(cursor ? { createdAt: { lt: new Date(cursor) } } : {}) },
        orderBy: { createdAt: 'desc' },
        take: limit + 1, // on prend 1 de plus pour détecter s'il y a une page suivante
      }),
      db.notification.count({ where: { userId, read: false } }),
      db.vaultInvitation.count({
        where: {
          invitedEmail: session.user.email.toLowerCase(),
          status: 'pending',
          expiresAt: { gt: new Date() },
        },
      }),
      db.vault.findMany({
        where: {
          OR: [
            { userId, partnerId: { not: null } },
            { partnerId: userId },
          ],
        },
        select: { id: true },
      }),
    ]);

    const duoVaultIds = duoVaults.map((v: { id: string }) => v.id);

    const [duoDepositsCount, pendingWithdrawRequestsCount] = await Promise.all([
      duoVaultIds.length > 0
        ? db.transaction.count({
            where: { vaultId: { in: duoVaultIds }, type: 'deposit', createdAt: { gt: since } },
          })
        : Promise.resolve(0),
      duoVaultIds.length > 0
        ? db.withdrawRequest.count({
            where: {
              vaultId: { in: duoVaultIds },
              status: 'pending',
              expiresAt: { gt: new Date() },
              requesterId: { not: userId },
            },
          })
        : Promise.resolve(0),
    ]);

    // Gestion de la pagination (cursor-based)
    const hasMore = notifications.length > limit;
    const items = hasMore ? notifications.slice(0, limit) : notifications;
    const nextCursor = hasMore ? items[items.length - 1].createdAt.toISOString() : null;

    return NextResponse.json({
      // Nouvelles données structurées
      notifications: items.map((n: { id: string; type: string; title: string; body: string; data: string | null; read: boolean; createdAt: Date }) => ({
        id: n.id,
        type: n.type,
        title: n.title,
        body: n.body,
        data: n.data ? JSON.parse(n.data) : null,
        read: n.read,
        createdAt: n.createdAt.toISOString(),
      })),
      unreadCount,
      hasMore,
      nextCursor,
      // Compteurs sidebar (rétro-compatibilité avec l'ancien polling du layout)
      pendingInvitationsCount,
      duoDepositsCount,
      pendingWithdrawRequestsCount,
    });
  } catch (error) {
    console.error('GET /api/notifications:', error);
    return NextResponse.json({ error: 'Erreur interne du serveur' }, { status: 500 });
  }
}

// ─── PATCH — marquer toutes les notifs comme lues ─────────────────────────────
export async function PATCH(_req: NextRequest) {
  try {
    const session = (await getServerSession(authOptions)) as ExtendedSession | null;
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }

    await db.notification.updateMany({
      where: { userId: session.user.id, read: false },
      data: { read: true },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('PATCH /api/notifications:', error);
    return NextResponse.json({ error: 'Erreur interne du serveur' }, { status: 500 });
  }
}
