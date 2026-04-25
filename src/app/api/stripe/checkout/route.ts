import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { stripe, STRIPE_PRICES, PlanId } from '@/lib/stripe';
import { ExtendedSession } from '@/types/index';

export async function POST(req: NextRequest) {
  try {
    const session = (await getServerSession(authOptions)) as ExtendedSession | null;

    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }

    const body = await req.json();
    const planId = body.planId as PlanId;

    if (!planId || !STRIPE_PRICES[planId]) {
      return NextResponse.json({ error: 'Plan invalide' }, { status: 400 });
    }

    const priceId = STRIPE_PRICES[planId];

    // Chercher l'utilisateur par email (plus fiable que l'ID JWT qui peut être obsolète)
    const user = await db.user.findUnique({
      where: { email: session.user.email.toLowerCase() },
      select: { id: true, email: true, name: true },
    });

    if (!user) {
      return NextResponse.json(
        { error: 'Compte introuvable. Veuillez vous déconnecter et vous reconnecter.' },
        { status: 404 }
      );
    }

    const userId = user.id;

    // Trouver ou créer le record Subscription
    let subscription = await db.subscription.findUnique({
      where: { userId },
    });

    let stripeCustomerId = subscription?.stripeCustomerId;

    if (!stripeCustomerId) {
      // Chercher si un client Stripe existe déjà pour cet email
      const existingCustomers = await stripe.customers.list({ email: user.email!, limit: 1 });
      if (existingCustomers.data.length > 0) {
        stripeCustomerId = existingCustomers.data[0].id;
      } else {
        const customer = await stripe.customers.create({
          email: user.email!,
          metadata: { userId },
        });
        stripeCustomerId = customer.id;
      }

      if (!subscription) {
        subscription = await db.subscription.create({
          data: { userId, stripeCustomerId },
        });
      } else {
        subscription = await db.subscription.update({
          where: { userId },
          data: { stripeCustomerId },
        });
      }
    }

    // Créer la session Stripe Checkout
    const checkoutSession = await stripe.checkout.sessions.create({
      customer: stripeCustomerId,
      mode: 'subscription',
      payment_method_types: ['card'],
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${(process.env.NEXT_PUBLIC_APP_URL || '').trim()}/dashboard/abonnement?status=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${(process.env.NEXT_PUBLIC_APP_URL || '').trim()}/dashboard/abonnement?status=cancel`,
      metadata: { planId },
    });

    return NextResponse.json({ checkoutUrl: checkoutSession.url });
  } catch (error: any) {
    const msg = error?.message || error?.raw?.message || String(error);
    console.error('POST /api/stripe/checkout:', msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
