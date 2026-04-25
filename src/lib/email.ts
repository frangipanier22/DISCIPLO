import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);
const FROM_EMAIL = process.env.RESEND_FROM_EMAIL || 'Disciplo <onboarding@resend.dev>';
const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

export async function sendVerificationEmail(email: string, name: string, token: string) {
  const verificationUrl = `${APP_URL}/api/auth/verify-email?token=${token}`;
  const firstName = name.split(' ')[0];

  return resend.emails.send({
    from: FROM_EMAIL,
    to: email,
    subject: 'Vérifiez votre adresse email — Disciplo',
    html: `
      <!DOCTYPE html>
      <html>
      <head><meta charset="utf-8"></head>
      <body style="font-family: 'Helvetica Neue', Arial, sans-serif; background: #FAF8F4; margin: 0; padding: 40px 20px;">
        <div style="max-width: 520px; margin: 0 auto; background: white; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.08);">
          <!-- Header -->
          <div style="background: linear-gradient(135deg, #1F2937, #10B981); padding: 40px; text-align: center;">
            <h1 style="color: white; font-size: 28px; font-weight: 900; margin: 0; letter-spacing: -0.5px;">Disciplo</h1>
            <p style="color: rgba(255,255,255,0.8); margin: 8px 0 0; font-size: 14px;">Épargne verrouillée, richesse garantie</p>
          </div>

          <!-- Body -->
          <div style="padding: 40px;">
            <h2 style="color: #1F2937; font-size: 22px; font-weight: 800; margin: 0 0 16px;">Bonjour ${firstName}</h2>
            <p style="color: #4B5563; font-size: 16px; line-height: 1.6; margin: 0 0 24px;">
              Merci de vous être inscrit sur Disciplo ! Pour activer votre compte et commencer à épargner avec discipline, veuillez confirmer votre adresse email.
            </p>

            <div style="text-align: center; margin: 32px 0;">
              <a href="${verificationUrl}"
                style="display: inline-block; padding: 16px 40px; background: linear-gradient(135deg, #10B981, #FCD34D); color: #000; font-weight: 800; font-size: 16px; text-decoration: none; border-radius: 12px; box-shadow: 0 4px 12px rgba(16,185,129,0.3);">
                Confirmer mon email
              </a>
            </div>

            <p style="color: #9CA3AF; font-size: 13px; text-align: center; margin: 0 0 8px;">
              Ce lien expire dans <strong>24 heures</strong>.
            </p>
            <p style="color: #9CA3AF; font-size: 12px; text-align: center; margin: 0;">
              Si vous n'avez pas créé de compte Disciplo, ignorez cet email.
            </p>
          </div>

          <!-- Footer -->
          <div style="border-top: 1px solid #F3F4F6; padding: 24px 40px; text-align: center;">
            <p style="color: #9CA3AF; font-size: 12px; margin: 0;">© 2024 Disciplo. Tous droits réservés.</p>
          </div>
        </div>
      </body>
      </html>
    `,
  });
}

export async function sendWelcomeEmail(email: string, name: string) {
  const firstName = name.split(' ')[0];
  const dashboardUrl = `${APP_URL}/dashboard`;

  return resend.emails.send({
    from: FROM_EMAIL,
    to: email,
    subject: 'Bienvenue sur Disciplo',
    html: `
      <!DOCTYPE html>
      <html>
      <head><meta charset="utf-8"></head>
      <body style="font-family: 'Helvetica Neue', Arial, sans-serif; background: #FAF8F4; margin: 0; padding: 40px 20px;">
        <div style="max-width: 520px; margin: 0 auto; background: white; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.08);">
          <div style="background: linear-gradient(135deg, #1F2937, #10B981); padding: 40px; text-align: center;">
            <h1 style="color: white; font-size: 28px; font-weight: 900; margin: 0;">Disciplo</h1>
            <p style="color: rgba(255,255,255,0.8); margin: 8px 0 0; font-size: 14px;">Épargne verrouillée, richesse garantie</p>
          </div>
          <div style="padding: 40px;">
            <h2 style="color: #1F2937; font-size: 22px; font-weight: 800; margin: 0 0 16px;">Bienvenue ${firstName} !</h2>
            <p style="color: #4B5563; font-size: 16px; line-height: 1.6; margin: 0 0 24px;">
              Votre compte est maintenant actif. Vous êtes prêt à épargner avec discipline et à atteindre vos objectifs financiers.
            </p>
            <p style="color: #4B5563; font-size: 16px; line-height: 1.6; margin: 0 0 32px;">
              Commencez par créer votre premier coffre et définissez un objectif d'épargne. Zéro retrait anticipé, 100% dédication.
            </p>
            <div style="text-align: center; margin: 32px 0;">
              <a href="${dashboardUrl}"
                style="display: inline-block; padding: 16px 40px; background: linear-gradient(135deg, #10B981, #FCD34D); color: #000; font-weight: 800; font-size: 16px; text-decoration: none; border-radius: 12px;">
                Accéder à mon espace
              </a>
            </div>
          </div>
          <div style="border-top: 1px solid #F3F4F6; padding: 24px 40px; text-align: center;">
            <p style="color: #9CA3AF; font-size: 12px; margin: 0;">© 2024 Disciplo. Tous droits réservés.</p>
          </div>
        </div>
      </body>
      </html>
    `,
  });
}

export async function sendDuoVaultNotification(
  email: string,
  name: string,
  senderName: string,
  vaultName: string
) {
  const firstName = name.split(' ')[0];
  const dashboardUrl = `${APP_URL}/dashboard/coffres`;

  return resend.emails.send({
    from: FROM_EMAIL,
    to: email,
    subject: `${senderName} t'a ajouté à un coffre duo — Disciplo`,
    html: `
      <!DOCTYPE html>
      <html>
      <head><meta charset="utf-8"></head>
      <body style="font-family: 'Helvetica Neue', Arial, sans-serif; background: #FAF8F4; margin: 0; padding: 40px 20px;">
        <div style="max-width: 520px; margin: 0 auto; background: white; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.08);">
          <div style="background: linear-gradient(135deg, #7C3AED, #A855F7); padding: 40px; text-align: center;">
            <h1 style="color: white; font-size: 28px; font-weight: 900; margin: 0; letter-spacing: -0.5px;">Disciplo</h1>
            <p style="color: rgba(255,255,255,0.8); margin: 8px 0 0; font-size: 14px;">Coffre Duo</p>
          </div>
          <div style="padding: 40px;">
            <h2 style="color: #1F2937; font-size: 22px; font-weight: 800; margin: 0 0 16px;">Bonjour ${firstName} !</h2>
            <p style="color: #4B5563; font-size: 16px; line-height: 1.6; margin: 0 0 24px;">
              <strong>${senderName}</strong> t'a ajouté comme partenaire dans le coffre duo <strong>"${vaultName}"</strong>. Vous pouvez maintenant épargner ensemble vers votre objectif commun.
            </p>
            <div style="text-align: center; margin: 32px 0;">
              <a href="${dashboardUrl}"
                style="display: inline-block; padding: 16px 40px; background: linear-gradient(135deg, #7C3AED, #A855F7); color: white; font-weight: 800; font-size: 16px; text-decoration: none; border-radius: 12px; box-shadow: 0 4px 12px rgba(124,58,237,0.3);">
                Voir le coffre
              </a>
            </div>
          </div>
          <div style="border-top: 1px solid #F3F4F6; padding: 24px 40px; text-align: center;">
            <p style="color: #9CA3AF; font-size: 12px; margin: 0;">© 2024 Disciplo. Tous droits réservés.</p>
          </div>
        </div>
      </body>
      </html>
    `,
  });
}

export async function sendInvitationEmail(
  email: string,
  name: string,
  senderName: string,
  vaultName: string
) {
  const firstName = name.split(' ')[0];
  const dashboardUrl = `${APP_URL}/dashboard/coffres`;

  return resend.emails.send({
    from: FROM_EMAIL,
    to: email,
    subject: `${senderName} vous invite à rejoindre un coffre duo — Disciplo`,
    html: `
      <!DOCTYPE html>
      <html>
      <head><meta charset="utf-8"></head>
      <body style="font-family: 'Helvetica Neue', Arial, sans-serif; background: #FAF8F4; margin: 0; padding: 40px 20px;">
        <div style="max-width: 520px; margin: 0 auto; background: white; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.08);">
          <div style="background: linear-gradient(135deg, #1F2937, #10B981); padding: 40px; text-align: center;">
            <h1 style="color: white; font-size: 28px; font-weight: 900; margin: 0; letter-spacing: -0.5px;">Disciplo</h1>
            <p style="color: rgba(255,255,255,0.8); margin: 8px 0 0; font-size: 14px;">Épargne verrouillée, richesse garantie</p>
          </div>
          <div style="padding: 40px;">
            <h2 style="color: #1F2937; font-size: 22px; font-weight: 800; margin: 0 0 16px;">Bonjour ${firstName} !</h2>
            <p style="color: #4B5563; font-size: 16px; line-height: 1.6; margin: 0 0 24px;">
              <strong>${senderName}</strong> vous invite à rejoindre son coffre duo <strong>"${vaultName}"</strong> sur Disciplo.
            </p>
            <p style="color: #4B5563; font-size: 15px; line-height: 1.6; margin: 0 0 32px;">
              Connectez-vous à votre espace et rendez-vous dans la section <strong>Coffres</strong> pour accepter ou refuser cette invitation.
            </p>
            <div style="text-align: center; margin: 32px 0;">
              <a href="${dashboardUrl}"
                style="display: inline-block; padding: 16px 40px; background: linear-gradient(135deg, #7C3AED, #A855F7); color: white; font-weight: 800; font-size: 16px; text-decoration: none; border-radius: 12px; box-shadow: 0 4px 12px rgba(124,58,237,0.3);">
                Voir l'invitation
              </a>
            </div>
            <p style="color: #9CA3AF; font-size: 12px; text-align: center; margin: 0;">
              Cette invitation expire dans <strong>7 jours</strong>. Si vous ne connaissez pas cet utilisateur, ignorez cet email.
            </p>
          </div>
          <div style="border-top: 1px solid #F3F4F6; padding: 24px 40px; text-align: center;">
            <p style="color: #9CA3AF; font-size: 12px; margin: 0;">© 2024 Disciplo. Tous droits réservés.</p>
          </div>
        </div>
      </body>
      </html>
    `,
  });
}

export async function sendWithdrawRequestEmail(
  email: string,
  name: string,
  requesterName: string,
  vaultName: string,
  amount: number,
  isBreakingRules: boolean
) {
  const firstName = name.split(' ')[0];
  const dashboardUrl = `${APP_URL}/dashboard/coffres`;

  return resend.emails.send({
    from: FROM_EMAIL,
    to: email,
    subject: `${requesterName} demande un retrait dans votre coffre duo — Disciplo`,
    html: `
      <!DOCTYPE html>
      <html>
      <head><meta charset="utf-8"></head>
      <body style="font-family: 'Helvetica Neue', Arial, sans-serif; background: #FAF8F4; margin: 0; padding: 40px 20px;">
        <div style="max-width: 520px; margin: 0 auto; background: white; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.08);">
          <div style="background: linear-gradient(135deg, #374151, #EF4444); padding: 40px; text-align: center;">
            <h1 style="color: white; font-size: 28px; font-weight: 900; margin: 0; letter-spacing: -0.5px;">Disciplo</h1>
            <p style="color: rgba(255,255,255,0.8); margin: 8px 0 0; font-size: 14px;">Demande de retrait</p>
          </div>
          <div style="padding: 40px;">
            <h2 style="color: #1F2937; font-size: 22px; font-weight: 800; margin: 0 0 16px;">Bonjour ${firstName} !</h2>
            <p style="color: #4B5563; font-size: 16px; line-height: 1.6; margin: 0 0 24px;">
              <strong>${requesterName}</strong> souhaite retirer <strong>${amount.toFixed(2)}€</strong> du coffre duo <strong>"${vaultName}"</strong>.
              ${isBreakingRules ? '<br><br><strong>Attention :</strong> Ce retrait est anticipe et entraine une penalite de 3,50€.' : ''}
            </p>
            <p style="color: #4B5563; font-size: 15px; line-height: 1.6; margin: 0 0 32px;">
              Connectez-vous pour <strong>approuver</strong> ou <strong>refuser</strong> ce retrait. La demande expire dans <strong>48 heures</strong>.
            </p>
            <div style="text-align: center; margin: 32px 0;">
              <a href="${dashboardUrl}"
                style="display: inline-block; padding: 16px 40px; background: linear-gradient(135deg, #EF4444, #DC2626); color: white; font-weight: 800; font-size: 16px; text-decoration: none; border-radius: 12px; box-shadow: 0 4px 12px rgba(239,68,68,0.3);">
                Voir la demande
              </a>
            </div>
          </div>
          <div style="border-top: 1px solid #F3F4F6; padding: 24px 40px; text-align: center;">
            <p style="color: #9CA3AF; font-size: 12px; margin: 0;">© 2024 Disciplo. Tous droits réservés.</p>
          </div>
        </div>
      </body>
      </html>
    `,
  });
}

export async function sendReminderEmail(
  email: string,
  name: string,
  totalSavings: string,
  message: string,
  vaults: { name: string; balance: string; goal: string; percentage: number }[]
) {
  const firstName = name.split(' ')[0];
  const dashboardUrl = `${APP_URL}/dashboard`;

  const vaultsHtml = vaults.map(v => `
    <div style="background: #F9FAFB; border-radius: 8px; padding: 16px; margin-bottom: 12px;">
      <div style="display: flex; justify-content: space-between; align-items: center;">
        <span style="font-weight: 700; color: #1F2937;">${v.name}</span>
        <span style="font-size: 12px; background: #D1FAE5; color: #065F46; padding: 4px 10px; border-radius: 20px; font-weight: 700;">${v.percentage}%</span>
      </div>
      <div style="margin-top: 8px; background: #E5E7EB; border-radius: 4px; height: 6px; overflow: hidden;">
        <div style="width: ${v.percentage}%; background: linear-gradient(90deg, #10B981, #FCD34D); height: 100%;"></div>
      </div>
      <p style="margin: 6px 0 0; font-size: 13px; color: #6B7280;">${v.balance} / ${v.goal}</p>
    </div>
  `).join('');

  return resend.emails.send({
    from: FROM_EMAIL,
    to: email,
    subject: `Rappel épargne — ${totalSavings} épargnés`,
    html: `
      <!DOCTYPE html>
      <html>
      <head><meta charset="utf-8"></head>
      <body style="font-family: 'Helvetica Neue', Arial, sans-serif; background: #FAF8F4; margin: 0; padding: 40px 20px;">
        <div style="max-width: 520px; margin: 0 auto; background: white; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.08);">
          <div style="background: linear-gradient(135deg, #1F2937, #10B981); padding: 40px; text-align: center;">
            <h1 style="color: white; font-size: 28px; font-weight: 900; margin: 0;">Disciplo</h1>
          </div>
          <div style="padding: 40px;">
            <h2 style="color: #1F2937; font-size: 20px; font-weight: 800; margin: 0 0 8px;">Bonjour ${firstName}</h2>
            <p style="color: #10B981; font-style: italic; font-size: 15px; margin: 0 0 24px;">"${message}"</p>

            <div style="background: linear-gradient(135deg, #1F2937, #10B981); border-radius: 12px; padding: 20px; text-align: center; margin-bottom: 28px;">
              <p style="color: rgba(255,255,255,0.7); font-size: 12px; margin: 0 0 4px; font-weight: 700; text-transform: uppercase;">Total épargné</p>
              <p style="color: white; font-size: 36px; font-weight: 900; margin: 0;">${totalSavings}</p>
            </div>

            ${vaultsHtml}

            <div style="text-align: center; margin-top: 32px;">
              <a href="${dashboardUrl}"
                style="display: inline-block; padding: 14px 36px; background: linear-gradient(135deg, #10B981, #FCD34D); color: #000; font-weight: 800; font-size: 15px; text-decoration: none; border-radius: 12px;">
                Voir mon tableau de bord
              </a>
            </div>
          </div>
          <div style="border-top: 1px solid #F3F4F6; padding: 24px 40px; text-align: center;">
            <p style="color: #9CA3AF; font-size: 12px; margin: 0;">© 2024 Disciplo. Tous droits réservés.</p>
          </div>
        </div>
      </body>
      </html>
    `,
  });
}
