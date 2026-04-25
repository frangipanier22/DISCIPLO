import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { stripe } from '@/lib/stripe';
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

    // Vérifier l'abonnement actif
    const subscription = await db.subscription.findUnique({
      where: { userId: session.user.id },
    });

    if (subscription?.status !== 'active') {
      return NextResponse.json(
        { error: "Vous devez avoir un abonnement actif pour déposer de l'argent" },
        { status: 403 }
      );
    }

    const vault = await db.vault.findUnique({ where: { id: params.id } });

    // Autoriser le propriétaire ET le partenaire duo
    const canAccess =
      vault?.userId === session.user.id || vault?.partnerId === session.user.id;

    if (!vault || !canAccess) {
      return NextResponse.json({ error: 'Introuvable' }, { status: 404 });
    }

    const body = await req.json();
    const { amount } = body;

    if (!amount || amount <= 0) {
      return NextResponse.json({ error: 'Montant invalide' }, { status: 400 });
    }

    const amountInCents = Math.round(amount * 100);

    // Trouver ou créer le client Stripe
    let stripeCustomerId = subscription.stripeCustomerId;

    if (!stripeCustomerId) {
      const customer = await stripe.customers.create({
        email: session.user.email!,
        metadata: { userId: session.user.id },
      });
      stripeCustomerId = customer.id;
      await db.subscription.update({
        where: { userId: session.user.id },
        data: { stripeCustomerId },
      });
    }

    // Créer le PaymentIntent (non confirmé — confirmé côté frontend)
    const paymentIntent = await stripe.paymentIntents.create({
      amount: amountInCents,
      currency: 'eur',
      customer: stripeCustomerId,
      setup_future_usage: 'on_session',
      metadata: {
        vaultId: params.id,
        userId: session.user.id,
      },
    });

    return NextResponse.json({ clientSecret: paymentIntent.client_secret });
  } catch (error) {
    console.error('POST /api/vaults/[id]/deposit:', error);
    return NextResponse.json({ error: 'Erreur interne du serveur' }, { status: 500 });
  }
}
