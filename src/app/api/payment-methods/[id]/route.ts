import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { stripe } from '@/lib/stripe';
import { ExtendedSession } from '@/types/index';

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = (await getServerSession(authOptions)) as ExtendedSession | null;
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }

    const method = await db.savedPaymentMethod.findUnique({
      where: { id: params.id },
    });

    if (!method || method.userId !== session.user.id) {
      return NextResponse.json({ error: 'Introuvable' }, { status: 404 });
    }

    // Détacher de Stripe
    try {
      await stripe.paymentMethods.detach(method.stripePaymentMethodId);
    } catch {
      // Ignorer si déjà détachée côté Stripe
    }

    await db.savedPaymentMethod.delete({ where: { id: params.id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE /api/payment-methods/[id]:', error);
    return NextResponse.json({ error: 'Erreur interne' }, { status: 500 });
  }
}
