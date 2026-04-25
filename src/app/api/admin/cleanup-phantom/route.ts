import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// Route pour supprimer les comptes fantômes (sans mot de passe et sans coffres)
// Accès sécurisé par clé secrète
export async function DELETE(req: NextRequest) {
  const secret = req.nextUrl.searchParams.get('secret');
  if (secret !== process.env.NEXTAUTH_SECRET) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
  }

  const email = req.nextUrl.searchParams.get('email');
  if (!email) {
    return NextResponse.json({ error: 'Email requis' }, { status: 400 });
  }

  const user = await db.user.findUnique({
    where: { email },
    include: { vaults: true },
  });

  if (!user) {
    return NextResponse.json({ error: 'Utilisateur introuvable' }, { status: 404 });
  }

  if (user.password) {
    return NextResponse.json({ error: 'Ce compte a un mot de passe, suppression refusée' }, { status: 400 });
  }

  if (user.vaults.length > 0) {
    return NextResponse.json({ error: 'Ce compte a des coffres, suppression refusée' }, { status: 400 });
  }

  // Supprimer les données liées
  await db.verificationToken.deleteMany({ where: { identifier: email } });
  await db.account.deleteMany({ where: { userId: user.id } });
  await db.subscription.deleteMany({ where: { userId: user.id } });
  await db.user.delete({ where: { id: user.id } });

  return NextResponse.json({ success: true, deleted: email });
}
