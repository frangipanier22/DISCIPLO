import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { ExtendedSession } from '@/types/index';
import { createNotification } from '@/lib/notifications';

// GET — récupère les messages d'un coffre duo
export async function GET(
  _req: NextRequest,
  { params }: { params: { vaultId: string } }
) {
  try {
    const session = (await getServerSession(authOptions)) as ExtendedSession | null;
    if (!session?.user?.id) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });

    const vault = await db.vault.findUnique({ where: { id: params.vaultId } });
    if (!vault) return NextResponse.json({ error: 'Coffre introuvable' }, { status: 404 });

    const isOwner = vault.userId === session.user.id;
    const isPartner = vault.partnerId === session.user.id;
    if (!isOwner && !isPartner) return NextResponse.json({ error: 'Accès refusé' }, { status: 403 });

    const messages = await db.message.findMany({
      where: { vaultId: params.vaultId },
      include: { sender: { select: { id: true, name: true, email: true } } },
      orderBy: { createdAt: 'asc' },
    });

    // Charger les demandes de retrait en attente associées
    const pendingRequests = await db.withdrawRequest.findMany({
      where: {
        vaultId: params.vaultId,
        status: 'pending',
        expiresAt: { gt: new Date() },
      },
      include: { requester: { select: { id: true, name: true, email: true } } },
    });

    const partnerId = vault.userId === session.user.id ? vault.partnerId : vault.userId;

    // Marquer les messages comme lus pour l'utilisateur courant
    await db.typingIndicator.upsert({
      where: { userId_vaultId: { userId: session.user.id, vaultId: params.vaultId } },
      update: { lastReadAt: new Date() },
      create: { userId: session.user.id, vaultId: params.vaultId, lastReadAt: new Date(), typingUpdatedAt: new Date() },
    });

    // Récupérer le statut de frappe + dernière lecture du partenaire
    let partnerTyping: { isTyping: boolean; isRecording: boolean } | null = null;
    let partnerLastReadAt: string | null = null;
    if (partnerId) {
      const indicator = await db.typingIndicator.findUnique({
        where: { userId_vaultId: { userId: partnerId, vaultId: params.vaultId } },
      });
      if (indicator) {
        // Statut frappe valide seulement si < 5s
        if ((Date.now() - indicator.typingUpdatedAt.getTime()) < 5000) {
          partnerTyping = { isTyping: indicator.isTyping, isRecording: indicator.isRecording };
        }
        if (indicator.lastReadAt) {
          partnerLastReadAt = indicator.lastReadAt.toISOString();
        }
      }
    }

    return NextResponse.json({ messages, pendingRequests, userId: session.user.id, partnerTyping, partnerLastReadAt });
  } catch (error) {
    console.error('GET /api/messages/[vaultId]:', error);
    return NextResponse.json({ error: 'Erreur interne' }, { status: 500 });
  }
}

// POST — envoie un message texte
export async function POST(
  req: NextRequest,
  { params }: { params: { vaultId: string } }
) {
  try {
    const session = (await getServerSession(authOptions)) as ExtendedSession | null;
    if (!session?.user?.id) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });

    const vault = await db.vault.findUnique({ where: { id: params.vaultId } });
    if (!vault) return NextResponse.json({ error: 'Coffre introuvable' }, { status: 404 });

    const isOwner = vault.userId === session.user.id;
    const isPartner = vault.partnerId === session.user.id;
    if (!isOwner && !isPartner) return NextResponse.json({ error: 'Accès refusé' }, { status: 403 });

    const body = await req.json();
    const { content, type, metadata } = body;

    if (type === 'audio') {
      if (!metadata) return NextResponse.json({ error: 'Audio manquant' }, { status: 400 });
      const message = await db.message.create({
        data: {
          vaultId: params.vaultId,
          senderId: session.user.id,
          content: 'Message vocal',
          type: 'audio',
          metadata,
        },
        include: { sender: { select: { id: true, name: true, email: true } } },
      });
      return NextResponse.json({ message });
    }

    if (!content?.trim()) return NextResponse.json({ error: 'Message vide' }, { status: 400 });
    if (content.length > 500) return NextResponse.json({ error: 'Message trop long (500 caractères max)' }, { status: 400 });

    const message = await db.message.create({
      data: {
        vaultId: params.vaultId,
        senderId: session.user.id,
        content: content.trim(),
        type: 'text',
      },
      include: { sender: { select: { id: true, name: true, email: true } } },
    });

    // Notifier le partenaire du nouveau message
    const recipientId = isOwner ? vault.partnerId : vault.userId;
    if (recipientId) {
      const senderName = session.user.name || session.user.email || 'Votre partenaire';
      await createNotification(recipientId, {
        type: 'message',
        title: 'Nouveau message',
        body: `${senderName} : ${content.trim().slice(0, 80)}${content.trim().length > 80 ? '…' : ''}`,
        data: { url: `/dashboard/messages`, vaultId: params.vaultId },
      });
    }

    return NextResponse.json({ message });
  } catch (error) {
    console.error('POST /api/messages/[vaultId]:', error);
    return NextResponse.json({ error: 'Erreur interne' }, { status: 500 });
  }
}
