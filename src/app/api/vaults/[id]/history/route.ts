import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { ExtendedSession } from '@/types/index';

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = (await getServerSession(authOptions)) as ExtendedSession | null;
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }

    const vault = await db.vault.findUnique({ where: { id: params.id } });
    const canAccess =
      vault?.userId === session.user.id || vault?.partnerId === session.user.id;

    if (!vault || !canAccess) {
      return NextResponse.json({ error: 'Introuvable' }, { status: 404 });
    }

    const transactions = await db.transaction.findMany({
      where: { vaultId: params.id },
      orderBy: { createdAt: 'asc' },
    });

    // Construire la courbe: solde cumulatif au fil du temps
    let running = 0;
    const points = [{ date: vault.createdAt.toISOString(), balanceInCents: 0 }];
    for (const tx of transactions) {
      const typeLower = tx.type.toLowerCase();
      if (typeLower === 'deposit') {
        running += tx.amountInCents;
      } else if (typeLower === 'withdraw' || typeLower === 'withdrawal') {
        running -= tx.amountInCents;
      }
      points.push({ date: tx.createdAt.toISOString(), balanceInCents: running });
    }

    return NextResponse.json({ points, goalAmount: vault.goalAmount });
  } catch (error) {
    console.error('GET /api/vaults/[id]/history:', error);
    return NextResponse.json({ error: 'Erreur interne du serveur' }, { status: 500 });
  }
}
