import { getServerSession } from 'next-auth';
import { NextResponse } from 'next/server';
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

// Route qui resync tous les abonnements Stripe actifs vers la DB
export async function POST() {
  try {
    const session = (await getServerSession(authOptions)) as ExtendedSession | null;
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }

    // Récupérer tous les utilisateurs en DB
    const users = await db.user.findMany({ select: { id: true, email: true } });
    const userByEmail = new Map(users.map(u => [u.email?.toLowerCase(), u]));

    // Récupérer tous les abonnements actifs dans Stripe
    const stripeSubscriptions = await stripe.subscriptions.list({
      status: 'all',
      limit: 100,
      expand: ['data.customer'],
    });

    const results: string[] = [];

    for (const sub of stripeSubscriptions.data) {
      const customer = sub.customer as any;
      const email = customer?.email?.toLowerCase();
      if (!email) continue;

      const user = userByEmail.get(email);
      if (!user) {
        results.push(`Pas d'utilisateur pour ${email}`);
        continue;
      }

      const priceId = sub.items?.data?.[0]?.price?.id;
      const plan = priceId ? getPlanFromPriceId(priceId) : null;
      const localStatus = stripeStatusToLocal(sub.status);

      await db.subscription.upsert({
        where: { userId: user.id },
        update: {
          stripeSubscriptionId: sub.id,
          stripeCustomerId: customer.id,
          status: localStatus,
          plan: plan ?? undefined,
          currentPeriodStart: new Date((sub as any).current_period_start * 1000),
          currentPeriodEnd: new Date((sub as any).current_period_end * 1000),
        },
        create: {
          userId: user.id,
          stripeSubscriptionId: sub.id,
          stripeCustomerId: customer.id,
          status: localStatus,
          plan: plan ?? undefined,
          currentPeriodStart: new Date((sub as any).current_period_start * 1000),
          currentPeriodEnd: new Date((sub as any).current_period_end * 1000),
        },
      });

      results.push(`${email} → ${localStatus} (${plan ?? 'plan inconnu'})`);
    }

    return NextResponse.json({ success: true, synced: results });
  } catch (error: any) {
    console.error('POST /api/admin/sync-subscriptions:', error?.message || error);
    return NextResponse.json({ error: error?.message || 'Erreur interne' }, { status: 500 });
  }
}
