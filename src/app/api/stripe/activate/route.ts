import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { stripe, STRIPE_PRICES } from '@/lib/stripe';
import { ExtendedSession } from '@/types/index';

function getPlanFromPriceId(priceId: string): string | null {
  for (const [plan, id] of Object.entries(STRIPE_PRICES)) {
    if (id === priceId) return plan;
  }
  return null;
}

function stripeStatusToLocal(status: string): string {
  if (status === 'active' || status === 'trialing') return 'active';
  if (status === 'canceled') return 'canceled';
  return 'inactive';
}

export async function POST(req: NextRequest) {
  try {
    const session = (await getServerSession(authOptions)) as ExtendedSession | null;
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }

    const { sessionId } = await req.json();
    if (!sessionId) {
      return NextResponse.json({ error: 'Session ID manquant' }, { status: 400 });
    }

    // Chercher l'utilisateur par email
    const user = await db.user.findUnique({
      where: { email: session.user.email.toLowerCase() },
      select: { id: true },
    });

    if (!user) {
      return NextResponse.json({ error: 'Compte introuvable.' }, { status: 404 });
    }

    const checkoutSession = await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ['subscription'],
    });

    if (checkoutSession.payment_status !== 'paid' && checkoutSession.status !== 'complete') {
      return NextResponse.json({ error: 'Paiement non confirmé' }, { status: 400 });
    }

    const stripeSubscription = checkoutSession.subscription as any;
    if (!stripeSubscription) {
      return NextResponse.json({ error: 'Abonnement introuvable' }, { status: 400 });
    }

    const priceId = stripeSubscription.items?.data?.[0]?.price?.id;
    const plan = priceId ? getPlanFromPriceId(priceId) : null;

    await db.subscription.upsert({
      where: { userId: user.id },
      update: {
        stripeSubscriptionId: stripeSubscription.id,
        stripeCustomerId: stripeSubscription.customer,
        status: stripeStatusToLocal(stripeSubscription.status),
        plan: plan ?? undefined,
        currentPeriodStart: new Date(stripeSubscription.current_period_start * 1000),
        currentPeriodEnd: new Date(stripeSubscription.current_period_end * 1000),
      },
      create: {
        userId: user.id,
        stripeSubscriptionId: stripeSubscription.id,
        stripeCustomerId: stripeSubscription.customer,
        status: stripeStatusToLocal(stripeSubscription.status),
        plan: plan ?? undefined,
        currentPeriodStart: new Date(stripeSubscription.current_period_start * 1000),
        currentPeriodEnd: new Date(stripeSubscription.current_period_end * 1000),
      },
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('POST /api/stripe/activate:', error?.message || error);
    return NextResponse.json({ error: 'Erreur interne du serveur' }, { status: 500 });
  }
}
