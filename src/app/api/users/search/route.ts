import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { ExtendedSession } from '@/types/index';

export async function GET(req: NextRequest) {
  try {
    const session = (await getServerSession(authOptions)) as ExtendedSession | null;
    if (!session?.user?.email) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });

    const q = req.nextUrl.searchParams.get('q')?.trim() || '';
    const plan = req.nextUrl.searchParams.get('plan') || '';
    if (q.length < 2) return NextResponse.json({ users: [] });

    const subscriptionFilter = plan === 'pro'
      ? { subscription: { status: 'active', plan: 'pro' } }
      : { subscription: { status: 'active' } };

    const users = await db.user.findMany({
      where: {
        AND: [
          { email: { not: session.user.email } },
          { OR: [
            { name: { contains: q, mode: 'insensitive' } },
            { email: { contains: q, mode: 'insensitive' } },
          ]},
          subscriptionFilter,
        ],
      },
      select: { id: true, name: true, email: true, subscription: { select: { plan: true, status: true } } },
      take: 10,
    });

    return NextResponse.json({ users });
  } catch (error) {
    console.error('GET /api/users/search:', error);
    return NextResponse.json({ error: 'Erreur interne' }, { status: 500 });
  }
}
