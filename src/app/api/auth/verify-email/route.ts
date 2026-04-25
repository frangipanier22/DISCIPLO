import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { sendWelcomeEmail } from '@/lib/email';

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get('token');

  if (!token) {
    return NextResponse.redirect(new URL('/verify-email?error=missing', req.url));
  }

  try {
    const verificationToken = await db.verificationToken.findUnique({
      where: { token },
    });

    if (!verificationToken) {
      return NextResponse.redirect(new URL('/verify-email?error=invalid', req.url));
    }

    if (verificationToken.expires < new Date()) {
      await db.verificationToken.delete({ where: { token } });
      return NextResponse.redirect(new URL('/verify-email?error=expired', req.url));
    }

    const user = await db.user.findUnique({
      where: { email: verificationToken.identifier },
    });

    if (!user) {
      return NextResponse.redirect(new URL('/verify-email?error=invalid', req.url));
    }

    // Marquer l'email comme vérifié
    await db.user.update({
      where: { id: user.id },
      data: { emailVerified: new Date() },
    });

    // Supprimer le token de vérification
    await db.verificationToken.delete({ where: { token } });

    // Envoyer l'email de bienvenue
    try {
      await sendWelcomeEmail(user.email!, user.name || 'Utilisateur');
    } catch {
      // Ne pas bloquer si l'email de bienvenue échoue
    }

    return NextResponse.redirect(new URL('/verify-email?success=true', req.url));
  } catch (error) {
    console.error('GET /api/auth/verify-email:', error);
    return NextResponse.redirect(new URL('/verify-email?error=server', req.url));
  }
}
