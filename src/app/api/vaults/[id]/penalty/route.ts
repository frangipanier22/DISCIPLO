import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { ExtendedSession } from '@/types/index';

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = (await getServerSession(authOptions)) as ExtendedSession | null;
    if (!session?.user?.id) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });

    // Vérifier abonnement premium/annuel
    const subscription = await db.subscription.findUnique({ where: { userId: session.user.id } });
    const isPremium = subscription?.status === 'active' && (subscription.plan === 'premium' || subscription.plan === 'annuel');
    if (!isPremium) return NextResponse.json({ error: 'Abonnement Premium ou Annuel requis' }, { status: 403 });

    const vault = await db.vault.findUnique({ where: { id: params.id } });
    if (!vault || vault.userId !== session.user.id) return NextResponse.json({ error: 'Introuvable' }, { status: 404 });

    const { penaltyAmount } = await req.json();
    if (penaltyAmount === undefined) return NextResponse.json({ error: 'Montant requis' }, { status: 400 });

    const amountInCents = penaltyAmount === null ? null : Math.round(parseFloat(penaltyAmount) * 100);
    if (amountInCents !== null && (amountInCents < 100 || amountInCents > 50000)) {
      return NextResponse.json({ error: 'Montant entre 1€ et 500€' }, { status: 400 });
    }

    const updated = await db.vault.update({
      where: { id: params.id },
      data: { penaltyAmount: amountInCents },
    });

    return NextResponse.json({ success: true, penaltyAmount: updated.penaltyAmount });
  } catch (error) {
    console.error('PUT /api/vaults/[id]/penalty:', error);
    return NextResponse.json({ error: 'Erreur interne' }, { status: 500 });
  }
}
