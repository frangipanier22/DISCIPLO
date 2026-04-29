import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { stripe } from '@/lib/stripe';
import { verifyPassword } from '@/lib/utils-server';
import { isDateInFuture } from '@/lib/utils-client';
import { processVaultRefund } from '@/lib/refund';
import { ExtendedSession } from '@/types/index';

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = (await getServerSession(authOptions)) as ExtendedSession | null;

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }

    const vault = await db.vault.findUnique({
      where: { id: params.id },
    });

    if (!vault || vault.userId !== session.user.id) {
      return NextResponse.json({ error: 'Introuvable' }, { status: 404 });
    }

    const body = await req.json();
    const { amount, unlockCode, penaltyPaymentIntentId } = body;

    if (!amount || amount <= 0) {
      return NextResponse.json(
        { error: 'Montant invalide' },
        { status: 400 }
      );
    }

    if (!unlockCode) {
      return NextResponse.json(
        { error: 'Code de déverrouillage requis' },
        { status: 400 }
      );
    }

    // Vérifier le code de déverrouillage
    const isCodeValid = await verifyPassword(unlockCode, vault.unlockCodeHash);
    if (!isCodeValid) {
      return NextResponse.json(
        { error: 'Code de déverrouillage incorrect' },
        { status: 401 }
      );
    }

    const amountInCents = Math.round(amount * 100);

    // Vérifier si le solde est suffisant
    if (vault.balanceInCents < amountInCents) {
      return NextResponse.json(
        { error: 'Solde insuffisant' },
        { status: 400 }
      );
    }

    // Vérifier les règles de verrouillage
    let isBreakingRules = false;

    if (vault.lockType === 'date' && vault.lockUntilDate) {
      if (isDateInFuture(vault.lockUntilDate)) {
        isBreakingRules = true;
      }
    } else if (vault.lockType === 'goal') {
      if (vault.balanceInCents < vault.goalAmount) {
        isBreakingRules = true;
      }
    }

    // Si rupture de règles, vérifier que la pénalité a été payée
    let penalty = null;
    if (isBreakingRules) {
      if (!penaltyPaymentIntentId) {
        return NextResponse.json(
          { error: 'Pénalité de 3,50€ requise avant le retrait', requiresPenalty: true },
          { status: 402 }
        );
      }

      // Vérifier que le PaymentIntent Stripe est bien "succeeded"
      const paymentIntent = await stripe.paymentIntents.retrieve(penaltyPaymentIntentId);
      if (paymentIntent.status !== 'succeeded') {
        return NextResponse.json(
          { error: 'Le paiement de la pénalité n\'a pas été confirmé' },
          { status: 402 }
        );
      }

      const penaltyAmountInCents = vault.penaltyAmount ?? 350;
      penalty = await db.penalty.create({
        data: {
          userId: session.user.id,
          vaultId: params.id,
          amountInCents: penaltyAmountInCents,
          status: 'paid',
          paidAt: new Date(),
        },
      });

      await db.transaction.create({
        data: {
          vaultId: params.id,
          type: 'penalty',
          amountInCents: penaltyAmountInCents,
          note: 'Pénalité payée : rupture de coffre Disciplo',
        },
      });
    }

    // Rembourser via Stripe (FIFO sur les dépôts)
    const { refunded, missing, stripeRefundIds } = await processVaultRefund(params.id, amountInCents);

    // Créer la transaction de retrait
    const transaction = await db.transaction.create({
      data: {
        vaultId: params.id,
        type: 'withdraw',
        amountInCents,
        note: isBreakingRules
          ? `Retrait de ${amount}€ (rupture) — remboursé ${(refunded / 100).toFixed(2)}€ via Stripe`
          : `Retrait de ${amount}€ — remboursé ${(refunded / 100).toFixed(2)}€ via Stripe`,
      },
    });

    // Mettre à jour le solde du coffre
    const updatedVault = await db.vault.update({
      where: { id: params.id },
      data: { balanceInCents: { decrement: amountInCents } },
    });

    return NextResponse.json({
      vault: updatedVault,
      transaction,
      penalty,
      isBreakingRules,
      refunded,
      missing,
      stripeRefundIds,
      message: isBreakingRules
        ? `Retrait effectué avec pénalité. ${(refunded / 100).toFixed(2)}€ remboursés sur votre carte sous 5 à 10 jours.`
        : `Retrait effectué. ${(refunded / 100).toFixed(2)}€ remboursés sur votre carte sous 5 à 10 jours.`,
    });
  } catch (error) {
    console.error('POST /api/vaults/[id]/withdraw:', error);
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}
