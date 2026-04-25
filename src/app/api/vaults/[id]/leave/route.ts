import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { ExtendedSession } from '@/types/index';

// Quitter un coffre partagé (partenaire) ou retirer le partenaire (propriétaire)
export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = (await getServerSession(authOptions)) as ExtendedSession | null;
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }

    const vault = await db.vault.findUnique({ where: { id: params.id } });
    if (!vault) return NextResponse.json({ error: 'Coffre introuvable' }, { status: 404 });

    const isOwner = vault.userId === session.user.id;
    const isPartner = vault.partnerId === session.user.id;

    if (!isOwner && !isPartner) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 403 });
    }

    await db.vault.update({ where: { id: params.id }, data: { partnerId: null } });
    await db.vaultInvitation.deleteMany({ where: { vaultId: params.id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE /api/vaults/[id]/leave:', error);
    return NextResponse.json({ error: 'Erreur interne du serveur' }, { status: 500 });
  }
}
