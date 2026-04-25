import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { hashPassword } from '@/lib/utils-server';
import { sendVerificationEmail } from '@/lib/email';
import crypto from 'crypto';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, email, password } = body;

    if (!name || !email || !password) {
      return NextResponse.json(
        { error: 'Champs obligatoires manquants' },
        { status: 400 }
      );
    }

    // Vérifier si l'utilisateur existe déjà
    const existingUser = await db.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: 'Un utilisateur avec cet email existe déjà' },
        { status: 409 }
      );
    }

    // Hasher le mot de passe
    const hashedPassword = await hashPassword(password);

    const user = await db.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        emailVerified: new Date(),
      },
    });

    // Créer un record d'abonnement inactif
    try {
      await db.subscription.create({
        data: {
          userId: user.id,
          status: 'inactive',
        },
      });
    } catch (subError) {
      console.error('Erreur création subscription (non bloquant):', subError);
    }

    // Créer le token de vérification email (valide 24h)
    const token = crypto.randomBytes(32).toString('hex');
    const expires = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await db.verificationToken.create({
      data: {
        identifier: email,
        token,
        expires,
      },
    });

    // Envoyer l'email de vérification
    let emailSent = false;
    let emailError: string | null = null;
    try {
      await sendVerificationEmail(email, name, token);
      emailSent = true;
    } catch (err) {
      emailError = err instanceof Error ? err.message : String(err);
      console.error('Erreur envoi email de vérification:', emailError);
    }

    return NextResponse.json(
      { id: user.id, email: user.email, name: user.name, emailSent, emailError },
      { status: 201 }
    );
  } catch (error) {
    let message = 'Erreur interne du serveur';
    if (error instanceof Error) {
      message += ' : ' + error.message;
      console.error('POST /api/auth/signup:', error.message, error.stack);
    } else {
      console.error('POST /api/auth/signup:', error);
    }
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
