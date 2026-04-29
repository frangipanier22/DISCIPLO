import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { verifyPassword } from '@/lib/utils-server';
import { processVaultRefund } from '@/lib/refund';
import { ExtendedSession } from '@/types/index';

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string; requestId: string } }
) {
  try {
    const session = (await getServerSession(authOptions)) as ExtendedSession | null;
    if (!session?.user?.id) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });

    const vault = await db.vault.findUnique({ where: { id: params.id } });
    if (!vault) return NextResponse.json({ error: 'Coffre introuvable' }, { status: 404 });

    // Seul le partenaire (pas le demandeur) peut approuver ou rejeter
    const isOwner = vault.userId === session.user.id;
    const isPartner = vault.partnerId === session.user.id;
    if (!isOwner && !isPartner) {
      return NextResponse.json({ error: 'Accès refusé' }, { status: 403 });
    }

    const withdrawRequest = await db.withdrawRequest.findUnique({
      where: { id: params.requestId },
    });
    if (!withdrawRequest || withdrawRequest.vaultId !== params.id) {
      return NextResponse.json({ error: 'Demande introuvable' }, { status: 404 });
    }
    if (withdrawRequest.status !== 'pending') {
      return NextResponse.json({ error: 'Demande déjà traitée' }, { status: 409 });
    }
    if (withdrawRequest.expiresAt < new Date()) {
      await db.withdrawRequest.update({ where: { id: params.requestId }, data: { status: 'rejected', respondedAt: new Date() } });
      return NextResponse.json({ error: 'Demande expirée' }, { status: 410 });
    }
    // Le demandeur ne peut pas approuver sa propre demande
    if (withdrawRequest.requesterId === session.user.id) {
      return NextResponse.json({ error: 'Vous ne pouvez pas approuver votre propre demande' }, { status: 403 });
    }

    const { action } = await req.json(); // "approve" | "reject"
    if (!['approve', 'reject'].includes(action)) {
      return NextResponse.json({ error: 'Action invalide' }, { status: 400 });
    }

    if (action === 'reject') {
      await db.withdrawRequest.update({
        where: { id: params.requestId },
        data: { status: 'rejected', respondedAt: new Date() },
      });
      return NextResponse.json({ success: true, action: 'rejected' });
    }

    // Approbation : exécuter le retrait
    // Re-vérifier le code (stocké en clair dans la demande, on le vérifie contre le hash du coffre)
    const isCodeValid = await verifyPassword(withdrawRequest.unlockCode, vault.unlockCodeHash);
    if (!isCodeValid) {
      await db.withdrawRequest.update({ where: { id: params.requestId }, data: { status: 'rejected', respondedAt: new Date() } });
      return NextResponse.json({ error: 'Code de déverrouillage invalide (coffre peut-être modifié)' }, { status: 401 });
    }

    // Vérifier solde
    if (vault.balanceInCents < withdrawRequest.amountInCents) {
      return NextResponse.json({ error: 'Solde insuffisant' }, { status: 400 });
    }

    // Enregistrer la pénalité si applicable
    if (withdrawRequest.isBreakingRules && withdrawRequest.penaltyPaymentIntentId) {
      await db.penalty.create({
        data: {
          userId: withdrawRequest.requesterId,
          vaultId: params.id,
          amountInCents: 350,
          status: 'paid',
          paidAt: new Date(),
        },
      });
      await db.transaction.create({
        data: { vaultId: params.id, type: 'penalty', amountInCents: 350, note: 'Pénalité payée : rupture de coffre Disciplo' },
      });
    }

    // Rembourser via Stripe (FIFO sur les dépôts)
    const { refunded, stripeRefundIds } = await processVaultRefund(
      params.id,
      withdrawRequest.amountInCents
    );

    await db.transaction.create({
      data: {
        vaultId: params.id,
        type: 'withdraw',
        amountInCents: withdrawRequest.amountInCents,
        note: withdrawRequest.isBreakingRules
          ? `Retrait de ${(withdrawRequest.amountInCents / 100).toFixed(2)}€ (rupture approuvée) — remboursé ${(refunded / 100).toFixed(2)}€ via Stripe`
          : `Retrait de ${(withdrawRequest.amountInCents / 100).toFixed(2)}€ (approuvé) — remboursé ${(refunded / 100).toFixed(2)}€ via Stripe`,
      },
    });

    const updatedVault = await db.vault.update({
      where: { id: params.id },
      data: { balanceInCents: { decrement: withdrawRequest.amountInCents } },
    });

    await db.withdrawRequest.update({
      where: { id: params.requestId },
      data: { status: 'approved', respondedAt: new Date() },
    });

    return NextResponse.json({
      success: true,
      action: 'approved',
      vault: updatedVault,
      refunded,
      stripeRefundIds,
      message: `Retrait approuvé. ${(refunded / 100).toFixed(2)}€ remboursés sur la carte du demandeur sous 5 à 10 jours.`,
    });
  } catch (error) {
    console.error('POST /api/vaults/[id]/withdraw/request/[requestId]/respond:', error);
    return NextResponse.json({ error: 'Erreur interne du serveur' }, { status: 500 });
  }
}
