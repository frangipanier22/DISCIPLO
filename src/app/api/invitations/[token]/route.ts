import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { ExtendedSession } from '@/types/index';

export async function POST(req: NextRequest, { params }: { params: { token: string } }) {
  try {
    const session = (await getServerSession(authOptions)) as ExtendedSession | null;
    if (!session?.user?.id || !session.user.email) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }

    const { action } = await req.json(); // "accept" | "decline"

    const invitation = await db.vaultInvitation.findUnique({
      where: { token: params.token },
      include: { vault: true },
    });

    if (!invitation) {
      return NextResponse.json({ error: 'Invitation introuvable' }, { status: 404 });
    }
    if (invitation.invitedEmail !== session.user.email.toLowerCase()) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 403 });
    }
    if (invitation.status !== 'pending') {
      return NextResponse.json({ error: 'Invitation déjà traitée' }, { status: 400 });
    }
    if (invitation.expiresAt < new Date()) {
      await db.vaultInvitation.update({ where: { token: params.token }, data: { status: 'declined' } });
      return NextResponse.json({ error: 'Invitation expirée' }, { status: 400 });
    }

    if (action === 'accept') {
      if (invitation.vault.partnerId) {
        return NextResponse.json({ error: 'Ce coffre a déjà un partenaire' }, { status: 400 });
      }
      await db.vault.update({
        where: { id: invitation.vaultId },
        data: { partnerId: session.user.id },
      });
      await db.vaultInvitation.update({
        where: { token: params.token },
        data: { status: 'accepted' },
      });
      return NextResponse.json({ success: true, action: 'accepted' });
    } else {
      await db.vaultInvitation.update({
        where: { token: params.token },
        data: { status: 'declined' },
      });
      return NextResponse.json({ success: true, action: 'declined' });
    }
  } catch (error) {
    console.error('POST /api/invitations/[token]:', error);
    return NextResponse.json({ error: 'Erreur interne du serveur' }, { status: 500 });
  }
}
