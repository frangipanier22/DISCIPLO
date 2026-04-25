import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { verifyPassword, hashPassword, encryptCode } from '@/lib/utils-server';
import { ExtendedSession } from '@/types/index';

export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = (await getServerSession(authOptions)) as ExtendedSession | null;
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }

    const vault = await db.vault.findUnique({ where: { id: params.id } });
    if (!vault || vault.userId !== session.user.id) {
      return NextResponse.json({ error: 'Introuvable' }, { status: 404 });
    }

    const { currentCode, newCode } = await req.json();
    if (!currentCode || !newCode) {
      return NextResponse.json({ error: 'Codes requis' }, { status: 400 });
    }
    if (newCode.length < 4) {
      return NextResponse.json({ error: 'Le nouveau code doit contenir au moins 4 caractères' }, { status: 400 });
    }

    const isValid = await verifyPassword(currentCode, vault.unlockCodeHash);
    if (!isValid) {
      return NextResponse.json({ error: 'Code actuel incorrect' }, { status: 401 });
    }

    const newHash = await hashPassword(newCode);
    const newEncrypted = encryptCode(newCode);
    await db.vault.update({
      where: { id: params.id },
      data: { unlockCodeHash: newHash, unlockCodeEncrypted: newEncrypted },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('PUT /api/vaults/[id]/code:', error);
    return NextResponse.json({ error: 'Erreur interne du serveur' }, { status: 500 });
  }
}
