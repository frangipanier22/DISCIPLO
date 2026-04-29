import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { createNotification } from '@/lib/notifications';
import { ExtendedSession } from '@/types/index';

async function getContactRequest(contactId: string, userId: string) {
  const cr = await db.contactRequest.findUnique({
    where: { id: contactId },
    include: {
      sender: { select: { id: true, name: true, email: true } },
      receiver: { select: { id: true, name: true, email: true } },
    },
  });
  if (!cr) return null;
  if (cr.senderId !== userId && cr.receiverId !== userId) return null;
  if (cr.status !== 'accepted') return null;
  return cr;
}

export async function GET(req: NextRequest, { params }: { params: { contactId: string } }) {
  try {
    const session = (await getServerSession(authOptions)) as ExtendedSession | null;
    if (!session?.user?.id) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });

    const cr = await getContactRequest(params.contactId, session.user.id);
    if (!cr) return NextResponse.json({ error: 'Contact introuvable ou non autorisé' }, { status: 404 });

    const messages = await db.directMessage.findMany({
      where: { contactRequestId: params.contactId },
      orderBy: { createdAt: 'asc' },
      include: { sender: { select: { id: true, name: true, email: true } } },
    });

    const partner = cr.senderId === session.user.id ? cr.receiver : cr.sender;

    return NextResponse.json({ messages, userId: session.user.id, partner });
  } catch (error) {
    console.error('GET /api/direct-messages/[contactId]:', error);
    return NextResponse.json({ error: 'Erreur interne' }, { status: 500 });
  }
}

export async function POST(req: NextRequest, { params }: { params: { contactId: string } }) {
  try {
    const session = (await getServerSession(authOptions)) as ExtendedSession | null;
    if (!session?.user?.id) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });

    const cr = await getContactRequest(params.contactId, session.user.id);
    if (!cr) return NextResponse.json({ error: 'Contact introuvable ou non autorisé' }, { status: 404 });

    const { content, type = 'text', metadata } = await req.json();
    if (!content?.trim() && type === 'text') {
      return NextResponse.json({ error: 'Message vide' }, { status: 400 });
    }

    const message = await db.directMessage.create({
      data: {
        contactRequestId: params.contactId,
        senderId: session.user.id,
        content: content || '',
        type,
        metadata: metadata || null,
      },
    });

    // Mettre à jour updatedAt du contact pour le tri
    await db.contactRequest.update({
      where: { id: params.contactId },
      data: { updatedAt: new Date() },
    });

    const partnerId = cr.senderId === session.user.id ? cr.receiverId : cr.senderId;
    const senderName = session.user.name || session.user.email || 'Un membre';
    await createNotification(partnerId, {
      type: 'message',
      title: 'Nouveau message',
      body: `${senderName} vous a envoyé un message`,
      data: { url: '/dashboard/messages', contactRequestId: params.contactId },
    });

    return NextResponse.json({ message });
  } catch (error) {
    console.error('POST /api/direct-messages/[contactId]:', error);
    return NextResponse.json({ error: 'Erreur interne' }, { status: 500 });
  }
}
