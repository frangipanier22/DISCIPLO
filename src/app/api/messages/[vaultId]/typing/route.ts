import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { ExtendedSession } from '@/types/index';

// PUT — met à jour le statut de frappe/enregistrement de l'utilisateur
export async function PUT(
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
    const isTyping = Boolean(body.isTyping);
    const isRecording = Boolean(body.isRecording);

    await db.typingIndicator.upsert({
      where: { userId_vaultId: { userId: session.user.id, vaultId: params.vaultId } },
      update: { isTyping, isRecording, typingUpdatedAt: new Date() },
      create: { userId: session.user.id, vaultId: params.vaultId, isTyping, isRecording, typingUpdatedAt: new Date() },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('PUT /api/messages/[vaultId]/typing:', error);
    return NextResponse.json({ error: 'Erreur interne' }, { status: 500 });
  }
}
