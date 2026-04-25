import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { ExtendedSession } from '@/types/index';
import crypto from 'crypto';
import { sendInvitationEmail } from '@/lib/email';
import { createNotification } from '@/lib/notifications';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = (await getServerSession(authOptions)) as ExtendedSession | null;
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }

    // Vérifier plan premium ou annuel (expéditeur)
    const subscription = await db.subscription.findUnique({
      where: { userId: session.user.id },
    });
    const plan = subscription?.plan;
    if (subscription?.status !== 'active' || (plan !== 'premium' && plan !== 'annuel')) {
      return NextResponse.json({ error: 'Abonnement Premium ou Annuel requis' }, { status: 403 });
    }

    const vault = await db.vault.findUnique({ where: { id: params.id } });
    if (!vault || vault.userId !== session.user.id) {
      return NextResponse.json({ error: 'Coffre introuvable' }, { status: 404 });
    }

    if (vault.partnerId) {
      return NextResponse.json({ error: 'Ce coffre a déjà un partenaire (duo complet)' }, { status: 400 });
    }

    const { email } = await req.json();
    if (!email) return NextResponse.json({ error: 'Email requis' }, { status: 400 });

    const emailLower = email.toLowerCase().trim();

    // Empêcher de s'inviter soi-même
    if (emailLower === session.user.email?.toLowerCase()) {
      return NextResponse.json({ error: 'Vous ne pouvez pas vous inviter vous-même' }, { status: 400 });
    }

    // Vérifier que le destinataire existe et a un abonnement Premium ou Annuel
    const invitedUser = await db.user.findUnique({
      where: { email: emailLower },
      select: {
        id: true,
        name: true,
        subscription: { select: { status: true, plan: true } },
      },
    });

    if (!invitedUser) {
      return NextResponse.json(
        { error: 'Aucun compte Disciplo trouvé avec cet email.' },
        { status: 404 }
      );
    }

    const invitedSub = invitedUser.subscription;
    const invitedEligible =
      invitedSub?.status === 'active' &&
      (invitedSub.plan === 'premium' || invitedSub.plan === 'annuel');

    if (!invitedEligible) {
      return NextResponse.json(
        {
          error:
            'Ce compte ne dispose pas d\'un abonnement Premium ou Annuel. Les coffres duo ne sont pas disponibles pour ce compte.',
        },
        { status: 403 }
      );
    }

    // Supprimer les anciennes invitations pending pour ce coffre
    await db.vaultInvitation.deleteMany({
      where: { vaultId: params.id, status: 'pending' },
    });

    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 jours

    await db.vaultInvitation.create({
      data: {
        vaultId: params.id,
        invitedEmail: emailLower,
        token,
        expiresAt,
      },
    });

    // Envoyer l'email de notification au destinataire
    const senderName = session.user.name || session.user.email || 'Un utilisateur';
    try {
      await sendInvitationEmail(
        emailLower,
        invitedUser.name || emailLower,
        senderName,
        vault.name
      );
    } catch (emailError) {
      console.error('Erreur envoi email invitation:', emailError);
      // On continue même si l'email échoue — l'invitation est quand même créée
    }

    // Notification temps réel pour l'utilisateur invité
    await createNotification(invitedUser.id, {
      type: 'invitation',
      title: 'Invitation coffre duo',
      body: `${senderName} vous invite à rejoindre le coffre « ${vault.name} »`,
      data: { url: '/dashboard/coffres' },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('POST /api/vaults/[id]/invite:', error);
    return NextResponse.json({ error: 'Erreur interne du serveur' }, { status: 500 });
  }
}
