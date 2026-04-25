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

    const { paymentIntentId, saveCard, note } = await req.json();

    if (!paymentIntentId) {
      return NextResponse.json({ error: 'paymentIntentId requis' }, { status: 400 });
    }

    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);

    if (paymentIntent.status !== 'succeeded') {
      return NextResponse.json({ error: 'Paiement non validé' }, { status: 400 });
    }

    if (
      paymentIntent.metadata.coffreFortId !== params.id ||
      paymentIntent.metadata.userId !== session.user.id
    ) {
      return NextResponse.json({ error: 'Paiement invalide' }, { status: 400 });
    }

    // Vérifier idempotence : ne pas créditer deux fois le même PI
    const existingTx = await db.coffreFortTransaction.findFirst({
      where: { coffreFortId: params.id, stripePaymentIntentId: paymentIntentId },
    });
    if (existingTx) {
      return NextResponse.json({ success: true, alreadyProcessed: true });
    }

    const amountInCents = paymentIntent.amount;

    // Sauvegarder la carte si demandé
    if (saveCard && paymentIntent.payment_method) {
      const pmId =
        typeof paymentIntent.payment_method === 'string'
          ? paymentIntent.payment_method
          : paymentIntent.payment_method.id;

      const existing = await db.savedPaymentMethod.findUnique({
        where: { stripePaymentMethodId: pmId },
      });

      if (!existing) {
        const pm = await stripe.paymentMethods.retrieve(pmId);
        if (pm.card) {
          await db.savedPaymentMethod.create({
            data: {
              userId: session.user.id,
              stripePaymentMethodId: pmId,
              brand: pm.card.brand,
              last4: pm.card.last4,
              expMonth: pm.card.exp_month,
              expYear: pm.card.exp_year,
            },
          });
        }
      }
    }

    // Créer la transaction et créditer le coffre fort
    await db.coffreFortTransaction.create({
      data: {
        coffreFortId: params.id,
        type: 'deposit',
        amountInCents,
        note: note || `Dépôt de ${(amountInCents / 100).toFixed(2)}€`,
        stripePaymentIntentId: paymentIntentId,
      },
    });

    const updated = await db.coffreFort.update({
      where: { id: params.id },
      data: { balanceInCents: { increment: amountInCents } },
    });

    return NextResponse.json({ success: true, coffreFort: updated });
  } catch (error) {
    console.error('POST /api/coffrefort/[id]/deposit/confirm:', error);
    return NextResponse.json({ error: 'Erreur interne du serveur' }, { status: 500 });
  }
}
