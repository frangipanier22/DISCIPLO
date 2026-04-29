import { getServerSession } from 'next-auth';
import { NextResponse } from 'next/server';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { ExtendedSession } from '@/types/index';

export async function GET() {
  try {
    const session = (await getServerSession(authOptions)) as ExtendedSession | null;
    if (!session?.user?.id) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });

    const myId = session.user.id;

    // Contacts acceptés (je suis sender ou receiver)
    const accepted = await db.contactRequest.findMany({
      where: {
        status: 'accepted',
        OR: [{ senderId: myId }, { receiverId: myId }],
      },
      include: {
        sender: { select: { id: true, name: true, email: true } },
        receiver: { select: { id: true, name: true, email: true } },
        directMessages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    // Demandes reçues en attente
    const pendingReceived = await db.contactRequest.findMany({
      where: { receiverId: myId, status: 'pending' },
      include: {
        sender: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Demandes envoyées en attente
    const pendingSent = await db.contactRequest.findMany({
      where: { senderId: myId, status: 'pending' },
      include: {
        receiver: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const acceptedContacts = accepted.map(cr => {
      const partner = cr.senderId === myId ? cr.receiver : cr.sender;
      const lastMsg = cr.directMessages[0] || null;
      return {
        contactRequestId: cr.id,
        partner,
        lastMessage: lastMsg ? { content: lastMsg.content, createdAt: lastMsg.createdAt, senderId: lastMsg.senderId } : null,
      };
    });

    return NextResponse.json({
      contacts: acceptedContacts,
      pendingReceived: pendingReceived.map(cr => ({
        id: cr.id,
        sender: cr.sender,
        createdAt: cr.createdAt,
      })),
      pendingSent: pendingSent.map(cr => ({
        id: cr.id,
        receiver: cr.receiver,
        createdAt: cr.createdAt,
      })),
    });
  } catch (error) {
    console.error('GET /api/contacts:', error);
    return NextResponse.json({ error: 'Erreur interne' }, { status: 500 });
  }
}
