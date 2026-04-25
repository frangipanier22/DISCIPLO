import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { verifyPassword } from '@/lib/utils-server';
import { isDateInFuture } from '@/lib/utils-client';
import { stripe } from '@/lib/stripe';
import { ExtendedSession } from '@/types/index';
import { sendWithdrawRequestEmail } from '@/lib/email';
import { createNotification } from '@/lib/notifications';

// GET — liste les demandes de retrait en attente pour ce coffre (côté partenaire)
export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = (await getServerSession(authOptions)) as ExtendedSession | null;
    if (!session?.user?.id) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });

    const vault = await db.vault.findUnique({ where: { id: params.id } });
    if (!vault) return NextResponse.json({ error: 'Introuvable' }, { status: 404 });

    // Seul le propriétaire ou le partenaire peut voir les demandes
    const isOwner = vault.userId === session.user.id;
    const isPartner = vault.partnerId === session.user.id;
    if (!isOwner && !isPartner) {
      return NextResponse.json({ error: 'Accès refusé' }, { status: 403 });
    }

    const requests = await db.withdrawRequest.findMany({
      where: {
        vaultId: params.id,
        status: 'pending',
        expiresAt: { gt: new Date() },
      },
      include: {
        requester: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ requests });
  } catch (error) {
    console.error('GET /api/vaults/[id]/withdraw/request:', error);
    return NextResponse.json({ error: 'Erreur interne du serveur' }, { status: 500 });
  }
}

// POST — crée une demande de retrait (nécessite approbation du partenaire)
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = (await getServerSession(authOptions)) as ExtendedSession | null;
    if (!session?.user?.id) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });

    const vault = await db.vault.findUnique({
      where: { id: params.id },
      include: {
        partner: { select: { id: true, name: true, email: true, subscription: { select: { status: true, plan: true } } } },
        user: { select: { id: true, name: true, email: true } },
      },
    });

    if (!vault) return NextResponse.json({ error: 'Introuvable' }, { status: 404 });

    const isOwner = vault.userId === session.user.id;
    const isPartner = vault.partnerId === session.user.id;
    if (!isOwner && !isPartner) {
      return NextResponse.json({ error: 'Accès refusé' }, { status: 403 });
    }

    const { amount, unlockCode, penaltyPaymentIntentId } = await req.json();
    if (!amount || amount <= 0) return NextResponse.json({ error: 'Montant invalide' }, { status: 400 });
    if (!unlockCode) return NextResponse.json({ error: 'Code requis' }, { status: 400 });

    // Vérifier le code
    const isCodeValid = await verifyPassword(unlockCode, vault.unlockCodeHash);
    if (!isCodeValid) return NextResponse.json({ error: 'Code de déverrouillage incorrect' }, { status: 401 });

    const amountInCents = Math.round(amount * 100);
    if (vault.balanceInCents < amountInCents) {
      return NextResponse.json({ error: 'Solde insuffisant' }, { status: 400 });
    }

    // Vérifier si règles cassées
    let isBreakingRules = false;
    if (vault.lockType === 'date' && vault.lockUntilDate) {
      if (isDateInFuture(vault.lockUntilDate)) isBreakingRules = true;
    } else if (vault.lockType === 'goal') {
      if (vault.balanceInCents < vault.goalAmount) isBreakingRules = true;
    }

    // Si rupture de règles, vérifier que la pénalité est payée
    if (isBreakingRules && !penaltyPaymentIntentId) {
      // Créer un PaymentIntent pour la pénalité
      const subscription = await db.subscription.findUnique({ where: { userId: session.user.id } });
      let stripeCustomerId = subscription?.stripeCustomerId;
      if (!stripeCustomerId) {
        const customer = await stripe.customers.create({
          email: session.user.email!,
          metadata: { userId: session.user.id },
        });
        stripeCustomerId = customer.id;
        if (subscription) {
          await db.subscription.update({ where: { userId: session.user.id }, data: { stripeCustomerId } });
        }
      }
      const penaltyInCents = vault.penaltyAmount ?? 350;
      const paymentIntent = await stripe.paymentIntents.create({
        amount: penaltyInCents,
        currency: 'eur',
        customer: stripeCustomerId,
        metadata: { type: 'penalty', vaultId: params.id, userId: session.user.id },
      });
      return NextResponse.json({ requiresPenalty: true, penaltyAmountEur: penaltyInCents / 100, clientSecret: paymentIntent.client_secret });
    }

    if (isBreakingRules && penaltyPaymentIntentId) {
      const pi = await stripe.paymentIntents.retrieve(penaltyPaymentIntentId);
      if (pi.status !== 'succeeded') {
        return NextResponse.json({ error: 'Pénalité non confirmée' }, { status: 402 });
      }
    }

    // Vérifier si le partenaire a un abonnement actif
    const partner = isOwner ? vault.partner : vault.user;
    const partnerSub = isOwner
      ? vault.partner?.subscription
      : await db.subscription.findUnique({ where: { userId: vault.userId } });

    const partnerHasActiveSub = partnerSub?.status === 'active' &&
      (partnerSub.plan === 'premium' || partnerSub.plan === 'annuel');

    // Si le partenaire n'a pas d'abonnement actif → retrait direct sans approbation
    if (!partnerHasActiveSub || !partner) {
      // Enregistrer la pénalité si applicable
      if (isBreakingRules && penaltyPaymentIntentId) {
        const penaltyInCents = vault.penaltyAmount ?? 350;
        await db.penalty.create({
          data: {
            userId: session.user.id,
            vaultId: params.id,
            amountInCents: penaltyInCents,
            status: 'paid',
            paidAt: new Date(),
          },
        });
        await db.transaction.create({
          data: { vaultId: params.id, type: 'penalty', amountInCents: penaltyInCents, note: 'Pénalité payée : rupture de coffre Disciplo' },
        });
      }
      const transaction = await db.transaction.create({
        data: {
          vaultId: params.id,
          type: 'withdraw',
          amountInCents,
          note: isBreakingRules ? `Retrait de ${amount}€ (rupture de coffre)` : `Retrait de ${amount}€`,
        },
      });
      const updatedVault = await db.vault.update({
        where: { id: params.id },
        data: { balanceInCents: { decrement: amountInCents } },
      });
      return NextResponse.json({ directWithdraw: true, vault: updatedVault, transaction, isBreakingRules });
    }

    // Partenaire a un abonnement actif → créer une demande d'approbation
    // Vérifier qu'il n'y a pas déjà une demande en attente
    const existingRequest = await db.withdrawRequest.findFirst({
      where: { vaultId: params.id, requesterId: session.user.id, status: 'pending', expiresAt: { gt: new Date() } },
    });
    if (existingRequest) {
      return NextResponse.json({ error: 'Une demande de retrait est déjà en attente' }, { status: 409 });
    }

    const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000); // 48h
    const request = await db.withdrawRequest.create({
      data: {
        vaultId: params.id,
        requesterId: session.user.id,
        amountInCents,
        unlockCode,
        isBreakingRules,
        penaltyPaymentIntentId: penaltyPaymentIntentId || null,
        expiresAt,
      },
    });

    // Créer un message automatique dans la messagerie
    const msgContent = isBreakingRules
      ? `${session.user.name || 'Votre partenaire'} demande un retrait anticipé de ${amount.toFixed(2)}€ (pénalité incluse). Appuyez sur Confirmer pour approuver.`
      : `${session.user.name || 'Votre partenaire'} demande un retrait de ${amount.toFixed(2)}€. Appuyez sur Confirmer pour approuver.`;
    try {
      await db.message.create({
        data: {
          vaultId: params.id,
          senderId: session.user.id,
          content: msgContent,
          type: 'withdraw_request',
          metadata: JSON.stringify({ withdrawRequestId: request.id, amount, isBreakingRules }),
        },
      });
    } catch (e) {
      console.error('Erreur création message retrait:', e);
    }

    // Envoyer un email au partenaire
    const requesterName = session.user.name || session.user.email || 'Votre partenaire';
    try {
      await sendWithdrawRequestEmail(
        partner.email!,
        partner.name || partner.email!,
        requesterName,
        vault.name,
        amount,
        isBreakingRules
      );
    } catch (e) {
      console.error('Erreur envoi email demande retrait:', e);
    }

    // Notification temps réel pour le partenaire qui doit approuver
    const partnerId = isOwner ? vault.partnerId! : vault.userId;
    await createNotification(partnerId, {
      type: 'withdraw_request',
      title: isBreakingRules ? 'Retrait anticipé en attente' : 'Demande de retrait',
      body: `${requesterName} demande un retrait de ${amount.toFixed(2)}€ sur « ${vault.name} »`,
      data: { url: '/dashboard/messages', vaultId: params.id, requestId: request.id },
    });

    return NextResponse.json({ requiresApproval: true, requestId: request.id });
  } catch (error) {
    console.error('POST /api/vaults/[id]/withdraw/request:', error);
    return NextResponse.json({ error: 'Erreur interne du serveur' }, { status: 500 });
  }
}
