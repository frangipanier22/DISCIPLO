import { getServerSession } from 'next-auth';
import { NextResponse } from 'next/server';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { stripe, STRIPE_PRICES } from '@/lib/stripe';
import { ExtendedSession } from '@/types/index';

export async function GET() {
  try {
    const session = (await getServerSession(authOptions)) as ExtendedSession | null;
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }

    const email = session.user.email.toLowerCase();
    const report: Record<string, any> = {};

    // 1. Vérifier si l'utilisateur existe en DB
    const userInDb = await db.user.findUnique({ where: { email }, select: { id: true, email: true, name: true } });
    report.user_in_db = userInDb ? { found: true, id: userInDb.id } : { found: false };

    // 2. Vérifier la subscription en DB
    if (userInDb) {
      const sub = await db.subscription.findUnique({ where: { userId: userInDb.id } });
      report.subscription_in_db = sub
        ? { found: true, status: sub.status, plan: sub.plan, stripeCustomerId: sub.stripeCustomerId, stripeSubscriptionId: sub.stripeSubscriptionId }
        : { found: false };
    }

    // 3. Vérifier la connexion Stripe
    try {
      const balance = await stripe.balance.retrieve();
      report.stripe_connected = true;
      report.stripe_mode = balance.livemode ? 'LIVE' : 'TEST';
    } catch (e: any) {
      report.stripe_connected = false;
      report.stripe_error = e?.message;
    }

    // 4. Vérifier les price IDs
    const priceChecks: Record<string, any> = {};
    for (const [plan, priceId] of Object.entries(STRIPE_PRICES)) {
      if (!priceId) { priceChecks[plan] = 'MANQUANT'; continue; }
      try {
        const price = await stripe.prices.retrieve(priceId);
        priceChecks[plan] = { ok: true, id: priceId, active: price.active, amount: price.unit_amount };
      } catch {
        priceChecks[plan] = { ok: false, id: priceId };
      }
    }
    report.stripe_prices = priceChecks;

    // 5. Chercher le client Stripe par email
    try {
      const customers = await stripe.customers.list({ email, limit: 5 });
      report.stripe_customers = customers.data.map(c => ({ id: c.id, email: c.email, created: new Date(c.created * 1000).toISOString() }));
    } catch (e: any) {
      report.stripe_customers_error = e?.message;
    }

    // 6. Chercher les abonnements Stripe pour ces clients
    if (report.stripe_customers?.length > 0) {
      const allSubs: any[] = [];
      for (const customer of report.stripe_customers) {
        const subs = await stripe.subscriptions.list({ customer: customer.id, limit: 5 });
        allSubs.push(...subs.data.map(s => ({
          id: s.id,
          status: s.status,
          plan: s.items?.data?.[0]?.price?.id,
          current_period_end: new Date((s as any).current_period_end * 1000).toISOString(),
        })));
      }
      report.stripe_subscriptions = allSubs;
    }

    return NextResponse.json(report, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message }, { status: 500 });
  }
}
