/**
 * PATCH /api/notifications/:id/read
 * Marque une notification spécifique comme lue.
 */

import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { ExtendedSession } from '@/types/index';

export async function PATCH(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = (await getServerSession(authOptions)) as ExtendedSession | null;
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }

    // On s'assure que la notif appartient bien à cet utilisateur
    const notif = await db.notification.findUnique({ where: { id: params.id } });
    if (!notif || notif.userId !== session.user.id) {
      return NextResponse.json({ error: 'Introuvable' }, { status: 404 });
    }

    await db.notification.update({
      where: { id: params.id },
      data: { read: true },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('PATCH /api/notifications/[id]/read:', error);
    return NextResponse.json({ error: 'Erreur interne du serveur' }, { status: 500 });
  }
}
