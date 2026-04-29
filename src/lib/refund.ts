import { stripe } from './stripe';
import { db } from './db';

/**
 * Rembourse `amountInCents` à l'utilisateur via les PaymentIntents Stripe
 * des dépôts du coffre, en ordre FIFO (plus ancien en premier).
 * Les dépôts sans PI Stripe (ex: ajout manuel) sont ignorés silencieusement.
 */
export async function processVaultRefund(
  vaultId: string,
  amountInCents: number
): Promise<{ refunded: number; missing: number; stripeRefundIds: string[] }> {
  const deposits = await db.transaction.findMany({
    where: {
      vaultId,
      type: 'deposit',
      stripePaymentIntentId: { not: null },
    },
    orderBy: { createdAt: 'asc' },
  });

  let remaining = amountInCents;
  const stripeRefundIds: string[] = [];

  for (const deposit of deposits) {
    if (remaining <= 0) break;

    const refundable = deposit.amountInCents - deposit.refundedInCents;
    if (refundable <= 0) continue;

    const refundAmount = Math.min(refundable, remaining);

    try {
      const refund = await stripe.refunds.create({
        payment_intent: deposit.stripePaymentIntentId!,
        amount: refundAmount,
        reason: 'requested_by_customer',
      });

      await db.transaction.update({
        where: { id: deposit.id },
        data: { refundedInCents: { increment: refundAmount } },
      });

      stripeRefundIds.push(refund.id);
      remaining -= refundAmount;
    } catch (err) {
      console.error(`Stripe refund failed for PI ${deposit.stripePaymentIntentId}:`, err);
    }
  }

  return {
    refunded: amountInCents - remaining,
    missing: remaining,
    stripeRefundIds,
  };
}
