import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { stripe } from '@/lib/stripe';
import { verifyPassword } from '@/lib/utils-server';
import { isDateInFuture } from '@/lib/utils-client';
import { ExtendedSession } from '@/types/index';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = (await getServerSession(authOptions)) as ExtendedSession | null;
    if (!session?.user?.id) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });

    const vault = await db.vault.findUnique({ where: { id: params.id } });
    if (!vault || vault.userId !== session.user.id) {
      return NextResponse.json({ error: 'Introuvable' }, { status: 404 });
    }

    const { amount, unlockCode } = await req.json();
    if (!amount || amount <= 0) return NextResponse.json({ error: 'Montant invalide' }, { status: 400 });
    if (!unlockCode) return NextResponse.json({ error: 'Code requis' }, { status: 400 });

    const isCodeValid = await verifyPassword(unlockCode, vault.unlockCodeHash);
    if (!isCodeValid) return NextResponse.json({ error: 'Code de déverrouillage incorrect' }, { status: 401 });

    const amountInCents = Math.round(amount * 100);
    if (vault.balanceInCents < amountInCents) {
      return NextResponse.json({ error: 'Solde insuffisant' }, { status: 400 });
    }

    // Vérifier si les règles sont cassées
    let isBreakingRules = false;
    if (vault.lockType === 'date' && vault.lockUntilDate) {
      if (isDateInFuture(vault.lockUntilDate)) isBreakingRules = true;
    } else if (vault.lockType === 'goal') {
      if (vault.balanceInCents < vault.goalAmount) isBreakingRules = true;
    }

    if (!isBreakingRules) {
      return NextResponse.json({ requiresPenalty: false });
    }

    // Pénalité requise — créer un PaymentIntent Stripe de 3,50€
    const subscription = await db.subscription.findUnique({ where: { userId: session.user.id } });
    let stripeCustomerId = subscription?.stripeCustomerId;

    if (!stripeCustomerId) {
      const customer = await stripe.customers.create({
        email: session.user.email!,
        metadata: { userId: session.user.id },
      });
      stripeCustomerId = customer.id;
      if (subscription) {
        await db.subscription.update({
          where: { userId: session.user.id },
          data: { stripeCustomerId },
        });
      }
    }

    const penaltyInCents = vault.penaltyAmount ?? 350;

    const paymentIntent = await stripe.paymentIntents.create({
      amount: penaltyInCents,
      currency: 'eur',
      customer: stripeCustomerId,
      metadata: { type: 'penalty', vaultId: params.id, userId: session.user.id },
    });

    return NextResponse.json({
      requiresPenalty: true,
      penaltyAmountEur: penaltyInCents / 100,
      clientSecret: paymentIntent.client_secret,
    });
  } catch (error) {
    console.error('POST /api/vaults/[id]/withdraw/check:', error);
    return NextResponse.json({ error: 'Erreur interne du serveur' }, { status: 500 });
  }
}
