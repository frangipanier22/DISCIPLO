import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { sendVerificationEmail } from '@/lib/email';
import crypto from 'crypto';

export async function POST(req: NextRequest) {
  try {
    const { email } = await req.json();

    if (!email) {
      return NextResponse.json({ error: 'Email requis' }, { status: 400 });
    }

    const user = await db.user.findUnique({ where: { email } });

    if (!user) {
      // On répond toujours OK pour ne pas divulguer si l'email existe
      return NextResponse.json({ success: true });
    }

    if (user.emailVerified) {
      return NextResponse.json({ error: 'Email déjà vérifié' }, { status: 400 });
    }

    // Supprimer l'ancien token s'il existe
    await db.verificationToken.deleteMany({
      where: { identifier: email },
    });

    // Créer un nouveau token
    const token = crypto.randomBytes(32).toString('hex');
    const expires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24h

    await db.verificationToken.create({
      data: { identifier: email, token, expires },
    });

    await sendVerificationEmail(email, user.name || 'Utilisateur', token);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('POST /api/auth/resend-verification:', error);
    return NextResponse.json({ error: 'Erreur interne du serveur' }, { status: 500 });
  }
}
