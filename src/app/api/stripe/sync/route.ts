import { getServerSession } from 'next-auth';
import { NextResponse } from 'next/server';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { stripe } from '@/lib/stripe';
import { ExtendedSession } from '@/types/index';

function stripeStatusToLocal(status: string): string {
  if (status === 'active' || status === 'trialing') return 'active';
  if (status === 'canceled') return 'canceled';
  return 'inactive';
}

export async function POST() {
  try {
    const session = (await getServerSession(authOptions)) as ExtendedSession | null;
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }

    const subscription = await db.subscription.findUnique({
      where: { userId: session.user.id },
    });

    if (!subscription?.stripeSubscriptionId) {
      return NextResponse.json({ error: 'Aucun abonnement Stripe trouvé' }, { status: 404 });
    }

    // Récupérer le statut réel depuis Stripe
    const stripeSub = await stripe.subscriptions.retrieve(subscription.stripeSubscriptionId);

    const localStatus = stripeStatusToLocal(stripeSub.status);
    const priceId = stripeSub.items?.data?.[0]?.price?.id;

    // Déterminer le plan depuis le price ID
    const { STRIPE_PRICES } = await import('@/lib/stripe');
    let plan = subscription.plan;
    if (priceId) {
      for (const [p, id] of Object.entries(STRIPE_PRICES)) {
        if (id === priceId) { plan = p; break; }
      }
    }

    await db.subscription.update({
      where: { userId: session.user.id },
      data: {
        status: localStatus,
        plan: plan ?? undefined,
        currentPeriodStart: new Date((stripeSub as any).current_period_start * 1000),
        currentPeriodEnd: new Date((stripeSub as any).current_period_end * 1000),
      },
    });

    return NextResponse.json({ success: true, status: localStatus, plan });
  } catch (error: any) {
    console.error('POST /api/stripe/sync:', error?.message || error);
    return NextResponse.json({ error: error?.message || 'Erreur interne' }, { status: 500 });
  }
}
