import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { createNotification } from '@/lib/notifications';
import { ExtendedSession } from '@/types/index';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = (await getServerSession(authOptions)) as ExtendedSession | null;
    if (!session?.user?.id) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });

    const { action } = await req.json();
    if (action !== 'accept' && action !== 'decline') {
      return NextResponse.json({ error: 'Action invalide' }, { status: 400 });
    }

    const contactRequest = await db.contactRequest.findUnique({
      where: { id: params.id },
      include: { sender: { select: { id: true, name: true, email: true } } },
    });

    if (!contactRequest) return NextResponse.json({ error: 'Demande introuvable' }, { status: 404 });
    if (contactRequest.receiverId !== session.user.id) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 403 });
    }
    if (contactRequest.status !== 'pending') {
      return NextResponse.json({ error: 'Cette demande a déjà été traitée' }, { status: 400 });
    }

    await db.contactRequest.update({
      where: { id: params.id },
      data: { status: action === 'accept' ? 'accepted' : 'declined' },
    });

    if (action === 'accept') {
      const receiverName = session.user.name || session.user.email || 'Un membre';
      await createNotification(contactRequest.sender.id, {
        type: 'message',
        title: 'Demande acceptée',
        body: `${receiverName} a accepté votre demande de contact`,
        data: { url: '/dashboard/messages' },
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('POST /api/contacts/[id]/respond:', error);
    return NextResponse.json({ error: 'Erreur interne' }, { status: 500 });
  }
}
