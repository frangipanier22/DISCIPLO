import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { ExtendedSession } from '@/types/index';

// GET — liste toutes les conversations duo de l'utilisateur (une par coffre duo)
export async function GET(req: NextRequest) {
  try {
    const session = (await getServerSession(authOptions)) as ExtendedSession | null;
    if (!session?.user?.id) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });

    const [ownDuoVaults, partnerVaults] = await Promise.all([
      db.vault.findMany({
        where: { userId: session.user.id, partnerId: { not: null } },
        include: {
          partner: { select: { id: true, name: true, email: true } },
          messages: { orderBy: { createdAt: 'desc' }, take: 1 },
        },
      }),
      db.vault.findMany({
        where: { partnerId: session.user.id },
        include: {
          user: { select: { id: true, name: true, email: true } },
          messages: { orderBy: { createdAt: 'desc' }, take: 1 },
        },
      }),
    ]);

    const conversations = [
      ...ownDuoVaults.map(v => ({
        vaultId: v.id,
        vaultName: v.name,
        partner: v.partner,
        lastMessage: v.messages[0] || null,
        isOwner: true,
      })),
      ...partnerVaults.map(v => ({
        vaultId: v.id,
        vaultName: v.name,
        partner: v.user,
        lastMessage: v.messages[0] || null,
        isOwner: false,
      })),
    ].sort((a, b) => {
      const aTime = a.lastMessage?.createdAt ? new Date(a.lastMessage.createdAt).getTime() : 0;
      const bTime = b.lastMessage?.createdAt ? new Date(b.lastMessage.createdAt).getTime() : 0;
      return bTime - aTime;
    });

    // Compter messages non lus (messages non envoyés par moi après ma dernière visite)
    const { searchParams } = new URL(req.url);
    const since = searchParams.get('since');
    let unreadCount = 0;
    if (since) {
      const sinceDate = new Date(parseInt(since));
      const allVaultIds = [...ownDuoVaults.map(v => v.id), ...partnerVaults.map(v => v.id)];
      if (allVaultIds.length > 0) {
        unreadCount = await db.message.count({
          where: {
            vaultId: { in: allVaultIds },
            senderId: { not: session.user.id },
            createdAt: { gt: sinceDate },
          },
        });
      }
    }

    return NextResponse.json({ conversations, unreadCount });
  } catch (error) {
    console.error('GET /api/messages:', error);
    return NextResponse.json({ error: 'Erreur interne' }, { status: 500 });
  }
}
