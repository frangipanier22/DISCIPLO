import type { Metadata, Viewport } from 'next';
import './globals.css';
import { ThemeProvider } from '@/providers/ThemeProvider';
import { SessionProvider } from '@/providers/SessionProvider';
import { NotificationProvider } from '@/providers/NotificationProvider';
import { I18nProvider } from '@/providers/I18nProvider';
import ToastStack from '@/components/ToastNotification';

export const metadata: Metadata = {
  title: 'Disciplo',
  description: 'Économisez automatiquement avec des coffres-forts verrouillés',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr" translate="no" suppressHydrationWarning>
      <head>
        <meta name="google" content="notranslate" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" />
        <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body className="font-sans transition-colors duration-300 overflow-x-hidden" style={{ backgroundColor: '#FAF8F4' }}>
        <SessionProvider>
          <ThemeProvider>
            <I18nProvider>
              <NotificationProvider>
                {children}
                <ToastStack />
              </NotificationProvider>
            </I18nProvider>
          </ThemeProvider>
        </SessionProvider>
      </body>
    </html>
  );
}
