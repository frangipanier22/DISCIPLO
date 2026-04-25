import { getServerSession } from 'next-auth';
import { NextResponse } from 'next/server';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { ExtendedSession } from '@/types/index';

export async function GET() {
  try {
    const session = (await getServerSession(authOptions)) as ExtendedSession | null;

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }

    const userId = session.user.id;

    // Récupérer les coffres (propriétaire ET partenaire duo)
    const [ownVaults, sharedVaults] = await Promise.all([
      db.vault.findMany({
        where: { userId },
        include: {
          transactions: {
            orderBy: { createdAt: 'desc' },
            take: 10,
          },
        },
      }),
      db.vault.findMany({
        where: { partnerId: userId },
        include: {
          transactions: {
            orderBy: { createdAt: 'desc' },
            take: 10,
          },
        },
      }),
    ]);

    const allVaults = [...ownVaults, ...sharedVaults];

    // Calculer les stats sur tous les coffres (propres + partagés)
    const totalSavingsInCents = allVaults.reduce((sum, v) => sum + v.balanceInCents, 0);
    const activeVaults = allVaults.length;
    const completedVaults = allVaults.filter(v => v.balanceInCents >= v.goalAmount && v.goalAmount > 0).length;

    // Récupérer les pénalités en cours
    const pendingPenalties = await db.penalty.findMany({
      where: { userId, status: 'due' },
    });

    // Récupérer les dernières transactions (coffres propres + coffres partagés)
    const allVaultIds = allVaults.map(v => v.id);
    const recentTransactions = await db.transaction.findMany({
      where: { vaultId: { in: allVaultIds } },
      include: {
        vault: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });

    // Abonnement
    const subscription = await db.subscription.findUnique({
      where: { userId },
    });

    return NextResponse.json({
      totalSavingsInCents,
      activeVaults,
      completedVaults,
      vaultCount: allVaults.length,
      vaults: allVaults.map(v => ({
        id: v.id,
        name: v.name,
        description: v.description,
        balanceInCents: v.balanceInCents,
        goalAmount: v.goalAmount,
        lockType: v.lockType,
        lockUntilDate: v.lockUntilDate,
        isActive: v.isActive,
        createdAt: v.createdAt,
      })),
      recentTransactions: recentTransactions.map(t => ({
        id: t.id,
        type: t.type,
        amountInCents: t.amountInCents,
        note: t.note,
        createdAt: t.createdAt,
        vaultName: t.vault.name,
      })),
      pendingPenalties: pendingPenalties.length,
      pendingPenaltiesAmountInCents: pendingPenalties.reduce((sum, p) => sum + p.amountInCents, 0),
      subscriptionActive: subscription?.status === 'active',
    });
  } catch (error) {
    console.error('GET /api/dashboard:', error);
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}
