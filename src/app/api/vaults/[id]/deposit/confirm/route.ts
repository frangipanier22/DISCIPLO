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

    const vault = await db.vault.findUnique({ where: { id: params.id } });
    const canAccess =
      vault?.userId === session.user.id || vault?.partnerId === session.user.id;

    if (!vault || !canAccess) {
      return NextResponse.json({ error: 'Introuvable' }, { status: 404 });
    }

    const { paymentIntentId, saveCard } = await req.json();

    if (!paymentIntentId) {
      return NextResponse.json({ error: 'paymentIntentId requis' }, { status: 400 });
    }

    // Vérifier le statut du paiement auprès de Stripe
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);

    if (paymentIntent.status !== 'succeeded') {
      return NextResponse.json({ error: 'Paiement non validé' }, { status: 400 });
    }

    // Vérifier que ce PI correspond bien au bon vault et utilisateur
    if (
      paymentIntent.metadata.vaultId !== params.id ||
      paymentIntent.metadata.userId !== session.user.id
    ) {
      return NextResponse.json({ error: 'Paiement invalide' }, { status: 400 });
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

    // Créer la transaction et mettre à jour le solde
    await db.transaction.create({
      data: {
        vaultId: params.id,
        type: 'deposit',
        amountInCents,
        note: `Dépôt de ${(amountInCents / 100).toFixed(2)}€`,
        stripePaymentIntentId: paymentIntentId,
      },
    });

    const updatedVault = await db.vault.update({
      where: { id: params.id },
      data: { balanceInCents: { increment: amountInCents } },
    });

    return NextResponse.json({ success: true, vault: updatedVault });
  } catch (error) {
    console.error('POST /api/vaults/[id]/deposit/confirm:', error);
    return NextResponse.json({ error: 'Erreur interne du serveur' }, { status: 500 });
  }
}
