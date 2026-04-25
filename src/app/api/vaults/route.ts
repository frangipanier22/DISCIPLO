import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { hashPassword, encryptCode } from '@/lib/utils-server';
import { ExtendedSession } from '@/types/index';
import { sendInvitationEmail } from '@/lib/email';
import crypto from 'crypto';

export async function GET(req: NextRequest) {
  try {
    const session = (await getServerSession(authOptions)) as ExtendedSession | null;

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }

    // Vérifier si l'utilisateur a un abonnement actif
    const subscription = await db.subscription.findUnique({
      where: { userId: session.user.id },
    });

    const [ownVaults, sharedVaults] = await Promise.all([
      db.vault.findMany({
        where: { userId: session.user.id },
        include: {
          partner: { select: { id: true, name: true, email: true, subscription: { select: { status: true, plan: true } } } },
          invitations: {
            where: { status: 'pending', expiresAt: { gt: new Date() } },
            select: { invitedEmail: true },
            take: 1,
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      db.vault.findMany({
        where: { partnerId: session.user.id },
        include: { user: { select: { id: true, name: true, email: true, subscription: { select: { status: true, plan: true } } } } },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const plan = subscription?.plan;
    const isPremium = subscription?.status === 'active' && (plan === 'premium' || plan === 'annuel');

    return NextResponse.json({
      vaults: ownVaults,
      sharedVaults,
      subscriptionActive: subscription?.status === 'active',
      isPremium,
      userId: session.user.id,
    });
  } catch (error) {
    console.error('GET /api/vaults:', error);
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = (await getServerSession(authOptions)) as ExtendedSession | null;

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }

    // Vérifier l'abonnement actif
    const subscription = await db.subscription.findUnique({
      where: { userId: session.user.id },
    });

    if (subscription?.status !== 'active') {
      return NextResponse.json(
        { error: "Vous devez avoir un abonnement actif pour créer un coffre Disciplo" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { name, description, goalAmount, lockType, lockUntilDate, unlockCode, partnerEmail } = body;

    if (!name || !goalAmount || !lockType || !unlockCode) {
      return NextResponse.json(
        { error: 'Champs obligatoires manquants' },
        { status: 400 }
      );
    }

    // Résoudre le partenaire si email fourni (coffre duo)
    let partnerUser: { id: string; name: string | null; email: string } | null = null;

    if (partnerEmail) {
      const emailLower = partnerEmail.toLowerCase().trim();

      if (emailLower === session.user.email?.toLowerCase()) {
        return NextResponse.json(
          { error: 'Vous ne pouvez pas vous ajouter vous-même comme partenaire' },
          { status: 400 }
        );
      }

      const found = await db.user.findUnique({
        where: { email: emailLower },
        select: {
          id: true,
          name: true,
          email: true,
          subscription: { select: { status: true, plan: true } },
        },
      });

      if (!found) {
        return NextResponse.json(
          { error: 'Aucun compte Disciplo trouvé avec cet email.' },
          { status: 404 }
        );
      }

      const sub = found.subscription;
      const eligible = sub?.status === 'active' && (sub.plan === 'premium' || sub.plan === 'annuel');
      if (!eligible) {
        return NextResponse.json(
          { error: 'Ce compte ne dispose pas d\'un abonnement Premium ou Annuel.' },
          { status: 403 }
        );
      }

      partnerUser = { id: found.id, name: found.name, email: found.email };
    }

    const unlockCodeHash = await hashPassword(unlockCode);
    const unlockCodeEncrypted = encryptCode(unlockCode);

    // Créer le coffre SANS partnerId — le partenaire doit accepter l'invitation
    const vault = await db.vault.create({
      data: {
        userId: session.user.id,
        partnerId: null,
        name,
        description: description || null,
        goalAmount: Math.round(goalAmount * 100),
        lockType,
        lockUntilDate: lockUntilDate ? new Date(lockUntilDate) : null,
        unlockCodeHash,
        unlockCodeEncrypted,
      },
    });

    // Si un partenaire est spécifié, créer une invitation qu'il devra accepter
    if (partnerUser) {
      const senderName = session.user.name || session.user.email || 'Un utilisateur';
      const token = crypto.randomBytes(32).toString('hex');
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 jours

      await db.vaultInvitation.create({
        data: {
          vaultId: vault.id,
          invitedEmail: partnerUser.email.toLowerCase(),
          token,
          expiresAt,
        },
      });

      try {
        await sendInvitationEmail(
          partnerUser.email,
          partnerUser.name || partnerUser.email,
          senderName,
          name
        );
      } catch (e) {
        console.error('Erreur envoi email invitation duo:', e);
      }
    }

    return NextResponse.json(vault, { status: 201 });
  } catch (error) {
    console.error('POST /api/vaults:', error);
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}
