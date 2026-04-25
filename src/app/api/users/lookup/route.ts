import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { ExtendedSession } from '@/types/index';

export async function GET(req: NextRequest) {
  try {
    const session = (await getServerSession(authOptions)) as ExtendedSession | null;
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }

    const email = req.nextUrl.searchParams.get('email')?.toLowerCase().trim();
    if (!email) return NextResponse.json({ error: 'Email requis' }, { status: 400 });

    if (email === session.user.email?.toLowerCase()) {
      return NextResponse.json({ found: false, reason: 'self' });
    }

    const user = await db.user.findUnique({
      where: { email },
      select: {
        id: true,
        name: true,
        subscription: { select: { status: true, plan: true } },
      },
    });

    if (!user) return NextResponse.json({ found: false, reason: 'not_found' });

    const sub = user.subscription;
    const eligible = sub?.status === 'active' && (sub.plan === 'premium' || sub.plan === 'annuel');

    return NextResponse.json({
      found: true,
      eligible,
      name: user.name || email,
    });
  } catch (error) {
    console.error('GET /api/users/lookup:', error);
    return NextResponse.json({ error: 'Erreur interne' }, { status: 500 });
  }
}
