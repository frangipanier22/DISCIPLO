/**
 * GET    /api/coffrefort/:id  — détail + historique complet
 * POST   /api/coffrefort/:id  — dépôt ou retrait
 * DELETE /api/coffrefort/:id  — supprime le coffre fort (code requis)
 */

import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { verifyPassword } from '@/lib/utils-server';
import { ExtendedSession } from '@/types/index';

type RouteContext = { params: { id: string } };

// ─── GET ──────────────────────────────────────────────────────────────────────
export async function GET(_req: NextRequest, { params }: RouteContext) {
  try {
    const session = (await getServerSession(authOptions)) as ExtendedSession | null;
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }

    const cf = await db.coffreFort.findUnique({
      where: { id: params.id },
      include: { transactions: { orderBy: { createdAt: 'desc' } } },
    });

    if (!cf || cf.userId !== session.user.id) {
      return NextResponse.json({ error: 'Introuvable' }, { status: 404 });
    }

    return NextResponse.json({ coffreFort: cf });
  } catch (error) {
    console.error('GET /api/coffrefort/[id]:', error);
    return NextResponse.json({ error: 'Erreur interne du serveur' }, { status: 500 });
  }
}

// ─── POST — dépôt ou retrait ──────────────────────────────────────────────────
export async function POST(req: NextRequest, { params }: RouteContext) {
  try {
    const session = (await getServerSession(authOptions)) as ExtendedSession | null;
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }

    const cf = await db.coffreFort.findUnique({ where: { id: params.id } });
    if (!cf || cf.userId !== session.user.id) {
      return NextResponse.json({ error: 'Introuvable' }, { status: 404 });
    }

    const { action, amount, unlockCode, note } = await req.json();

    if (!action || !['deposit', 'withdraw'].includes(action)) {
      return NextResponse.json({ error: 'Action invalide' }, { status: 400 });
    }
    if (!amount || amount <= 0) {
      return NextResponse.json({ error: 'Montant invalide' }, { status: 400 });
    }

    const amountInCents = Math.round(amount * 100);

    if (action === 'withdraw') {
      // Le retrait nécessite le code de déverrouillage
      if (!unlockCode) {
        return NextResponse.json({ error: 'Code de déverrouillage requis' }, { status: 400 });
      }
      const isValid = await verifyPassword(unlockCode, cf.unlockCodeHash);
      if (!isValid) {
        return NextResponse.json({ error: 'Code incorrect' }, { status: 401 });
      }
      if (cf.balanceInCents < amountInCents) {
        return NextResponse.json({ error: 'Solde insuffisant' }, { status: 400 });
      }
    }

    // Transaction + mise à jour solde
    const [transaction, updated] = await db.$transaction([
      db.coffreFortTransaction.create({
        data: {
          coffreFortId: cf.id,
          type: action,
          amountInCents,
          note: note?.trim() || null,
        },
      }),
      db.coffreFort.update({
        where: { id: cf.id },
        data: {
          balanceInCents:
            action === 'deposit'
              ? { increment: amountInCents }
              : { decrement: amountInCents },
        },
      }),
    ]);

    return NextResponse.json({ transaction, coffreFort: updated });
  } catch (error) {
    console.error('POST /api/coffrefort/[id]:', error);
    return NextResponse.json({ error: 'Erreur interne du serveur' }, { status: 500 });
  }
}

// ─── DELETE ───────────────────────────────────────────────────────────────────
export async function DELETE(req: NextRequest, { params }: RouteContext) {
  try {
    const session = (await getServerSession(authOptions)) as ExtendedSession | null;
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }

    const cf = await db.coffreFort.findUnique({ where: { id: params.id } });
    if (!cf || cf.userId !== session.user.id) {
      return NextResponse.json({ error: 'Introuvable' }, { status: 404 });
    }

    const { unlockCode } = await req.json();
    if (!unlockCode) {
      return NextResponse.json({ error: 'Code requis' }, { status: 400 });
    }
    const isValid = await verifyPassword(unlockCode, cf.unlockCodeHash);
    if (!isValid) {
      return NextResponse.json({ error: 'Code incorrect' }, { status: 401 });
    }

    await db.coffreFort.delete({ where: { id: cf.id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE /api/coffrefort/[id]:', error);
    return NextResponse.json({ error: 'Erreur interne du serveur' }, { status: 500 });
  }
}
