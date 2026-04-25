import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { verifyPassword, decryptCode } from '@/lib/utils-server';
import { ExtendedSession } from '@/types/index';

// POST — vérifie le mot de passe du compte et renvoie les codes déchiffrés
export async function POST(req: NextRequest) {
  try {
    const session = (await getServerSession(authOptions)) as ExtendedSession | null;
    if (!session?.user?.id) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });

    const { password } = await req.json();
    if (!password) return NextResponse.json({ error: 'Mot de passe requis' }, { status: 400 });

    // Récupérer le hash du mot de passe du compte
    const user = await db.user.findUnique({
      where: { id: session.user.id },
      select: { password: true },
    });

    if (!user?.password) {
      return NextResponse.json({ error: 'Compte sans mot de passe (connexion OAuth)' }, { status: 400 });
    }

    const isValid = await verifyPassword(password, user.password);
    if (!isValid) {
      return NextResponse.json({ error: 'Mot de passe incorrect' }, { status: 401 });
    }

    // Récupérer tous les coffres de l'utilisateur avec leur code chiffré
    const vaults = await db.vault.findMany({
      where: { userId: session.user.id },
      select: { id: true, name: true, unlockCodeEncrypted: true },
      orderBy: { createdAt: 'desc' },
    });

    const codes = vaults.map(v => ({
      id: v.id,
      name: v.name,
      code: v.unlockCodeEncrypted ? (decryptCode(v.unlockCodeEncrypted) ?? '—') : '—',
      hasCode: !!v.unlockCodeEncrypted,
    }));

    return NextResponse.json({ codes });
  } catch (error) {
    console.error('POST /api/vaults/codes:', error);
    return NextResponse.json({ error: 'Erreur interne' }, { status: 500 });
  }
}
