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

    const coffreFort = await db.coffreFort.findUnique({ where: { id: params.id } });
    if (!coffreFort || coffreFort.userId !== session.user.id) {
      return NextResponse.json({ error: 'Introuvable' }, { status: 404 });
    }

    const body = await req.json();
    const { amount } = body;

    if (!amount || amount <= 0) {
      return NextResponse.json({ error: 'Montant invalide' }, { status: 400 });
    }

    const amountInCents = Math.round(amount * 100);

    // Trouver ou créer le client Stripe (via subscription si elle existe, sinon via user)
    let stripeCustomerId: string | null = null;

    const subscription = await db.subscription.findUnique({
      where: { userId: session.user.id },
    });

    if (subscription?.stripeCustomerId) {
      stripeCustomerId = subscription.stripeCustomerId;
    } else {
      // Chercher si un customer Stripe existe déjà pour cet email
      const existingCustomers = await stripe.customers.list({
        email: session.user.email!,
        limit: 1,
      });

      if (existingCustomers.data.length > 0) {
        stripeCustomerId = existingCustomers.data[0].id;
      } else {
        const customer = await stripe.customers.create({
          email: session.user.email!,
          metadata: { userId: session.user.id },
        });
        stripeCustomerId = customer.id;
      }

      // Sauvegarder l'ID sur la subscription si elle existe
      if (subscription) {
        await db.subscription.update({
          where: { userId: session.user.id },
          data: { stripeCustomerId },
        });
      }
    }

    const paymentIntent = await stripe.paymentIntents.create({
      amount: amountInCents,
      currency: 'eur',
      customer: stripeCustomerId,
      setup_future_usage: 'on_session',
      metadata: {
        coffreFortId: params.id,
        userId: session.user.id,
      },
    });

    return NextResponse.json({ clientSecret: paymentIntent.client_secret });
  } catch (error) {
    console.error('POST /api/coffrefort/[id]/deposit:', error);
    return NextResponse.json({ error: 'Erreur interne du serveur' }, { status: 500 });
  }
}
