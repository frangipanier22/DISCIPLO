import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getRandomMotivationalMessage } from '@/lib/motivationalMessages';
import { formatCurrency } from '@/lib/utils-client';
import { sendReminderEmail } from '@/lib/email';

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization');
    if (authHeader !== `Bearer ${process.env.REMINDERS_SECRET || 'dev-secret'}`) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }

    const now = new Date();
    const currentHour = now.getHours();

    const reminderSettings = await db.reminderSettings.findMany({
      where: { enabled: true, hour: currentHour },
      include: { user: true },
    });

    if (reminderSettings.length === 0) {
      return NextResponse.json({ sent: 0 });
    }

    const results = [];

    for (const setting of reminderSettings) {
      const vaults = await db.vault.findMany({
        where: { userId: setting.userId, isActive: true },
      });

      if (vaults.length > 0 && setting.user.email) {
        const message = getRandomMotivationalMessage();
        const totalSavings = vaults.reduce((sum: number, v: any) => sum + v.balanceInCents, 0);

        const vaultsForEmail = vaults.map(v => ({
          name: v.name,
          balance: formatCurrency(v.balanceInCents),
          goal: formatCurrency(v.goalAmount),
          percentage: v.goalAmount > 0 ? Math.min(100, Math.round((v.balanceInCents / v.goalAmount) * 100)) : 0,
        }));

        try {
          await sendReminderEmail(
            setting.user.email,
            setting.user.name || 'Utilisateur',
            formatCurrency(totalSavings),
            message,
            vaultsForEmail
          );

          results.push({
            userId: setting.userId,
            email: setting.user.email,
            sent: true,
          });
        } catch (emailError) {
          console.error(`Erreur envoi rappel à ${setting.user.email}:`, emailError);
          results.push({
            userId: setting.userId,
            email: setting.user.email,
            sent: false,
            error: String(emailError),
          });
        }
      }
    }

    return NextResponse.json({ sent: results.filter(r => r.sent).length, results });
  } catch (error) {
    console.error('POST /api/reminders/run:', error);
    return NextResponse.json({ error: 'Erreur interne du serveur' }, { status: 500 });
  }
}
