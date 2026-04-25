/**
 * GET  /api/coffrefort  — liste tous les coffres forts de l'utilisateur
 * POST /api/coffrefort  — crée un nouveau coffre fort
 *
 * Accessible à TOUS les utilisateurs connectés, sans abonnement requis.
 */

import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { hashPassword, encryptCode } from '@/lib/utils-server';
import { ExtendedSession } from '@/types/index';

// ─── GET ──────────────────────────────────────────────────────────────────────
export async function GET(_req: NextRequest) {
  try {
    const session = (await getServerSession(authOptions)) as ExtendedSession | null;
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }

    const coffreForts = await db.coffreFort.findMany({
      where: { userId: session.user.id },
      include: {
        transactions: {
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ coffreForts });
  } catch (error) {
    console.error('GET /api/coffrefort:', error);
    return NextResponse.json({ error: 'Erreur interne du serveur' }, { status: 500 });
  }
}

// ─── POST ─────────────────────────────────────────────────────────────────────
export async function POST(req: NextRequest) {
  try {
    const session = (await getServerSession(authOptions)) as ExtendedSession | null;
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }

    const body = await req.json();
    const { name, description, unlockCode } = body;

    if (!name?.trim()) {
      return NextResponse.json({ error: 'Le nom est obligatoire' }, { status: 400 });
    }
    if (!unlockCode || unlockCode.length < 4) {
      return NextResponse.json({ error: 'Le code doit faire au moins 4 caractères' }, { status: 400 });
    }

    const unlockCodeHash = await hashPassword(unlockCode);
    const unlockCodeEncrypted = encryptCode(unlockCode);

    const coffreFort = await db.coffreFort.create({
      data: {
        userId: session.user.id,
        name: name.trim(),
        description: description?.trim() || null,
        unlockCodeHash,
        unlockCodeEncrypted,
      },
    });

    return NextResponse.json({ coffreFort }, { status: 201 });
  } catch (error) {
    console.error('POST /api/coffrefort:', error);
    return NextResponse.json({ error: 'Erreur interne du serveur' }, { status: 500 });
  }
}
