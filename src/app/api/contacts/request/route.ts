import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { createNotification } from '@/lib/notifications';
import { ExtendedSession } from '@/types/index';

export async function POST(req: NextRequest) {
  try {
    const session = (await getServerSession(authOptions)) as ExtendedSession | null;
    if (!session?.user?.id) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });

    const myId = session.user.id;

    // Vérifier abonnement actif (pro, premium, annuel)
    const subscription = await db.subscription.findUnique({ where: { userId: myId } });
    if (subscription?.status !== 'active') {
      return NextResponse.json({ error: 'Abonnement actif requis pour utiliser la messagerie' }, { status: 403 });
    }

    const { email } = await req.json();
    if (!email?.trim()) return NextResponse.json({ error: 'Email requis' }, { status: 400 });

    if (email.trim().toLowerCase() === session.user.email?.toLowerCase()) {
      return NextResponse.json({ error: 'Vous ne pouvez pas vous ajouter vous-même' }, { status: 400 });
    }

    // Trouver l'utilisateur cible par email
    const target = await db.user.findUnique({
      where: { email: email.trim().toLowerCase() },
      select: { id: true, name: true, email: true, subscription: { select: { status: true } } },
    });

    if (!target) {
      return NextResponse.json({ error: 'Aucun compte trouvé avec cette adresse email' }, { status: 404 });
    }

    if (target.subscription?.status !== 'active') {
      return NextResponse.json({ error: "Ce membre n'a pas d'abonnement actif" }, { status: 400 });
    }

    // Vérifier si une relation existe déjà (dans les deux sens)
    const existing = await db.contactRequest.findFirst({
      where: {
        OR: [
          { senderId: myId, receiverId: target.id },
          { senderId: target.id, receiverId: myId },
        ],
      },
    });

    if (existing) {
      if (existing.status === 'accepted') {
        return NextResponse.json({ error: 'Vous êtes déjà en contact avec cette personne' }, { status: 400 });
      }
      if (existing.status === 'pending') {
        if (existing.senderId === myId) {
          return NextResponse.json({ error: 'Demande déjà envoyée' }, { status: 400 });
        }
        // L'autre a déjà envoyé une demande → accepter automatiquement
        await db.contactRequest.update({
          where: { id: existing.id },
          data: { status: 'accepted' },
        });
        return NextResponse.json({ success: true, autoAccepted: true });
      }
      if (existing.status === 'declined') {
        // Recréer la demande
        await db.contactRequest.delete({ where: { id: existing.id } });
      }
    }

    const contactRequest = await db.contactRequest.create({
      data: { senderId: myId, receiverId: target.id },
    });

    const senderName = session.user.name || session.user.email || 'Un membre';
    await createNotification(target.id, {
      type: 'invitation',
      title: 'Demande de contact',
      body: `${senderName} vous a envoyé une demande de contact`,
      data: { url: '/dashboard/messages', contactRequestId: contactRequest.id },
    });

    return NextResponse.json({ success: true, contactRequestId: contactRequest.id });
  } catch (error) {
    console.error('POST /api/contacts/request:', error);
    return NextResponse.json({ error: 'Erreur interne' }, { status: 500 });
  }
}
