import type { Metadata, Viewport } from 'next';
import { ClerkProvider } from '@clerk/nextjs';
import { Bricolage_Grotesque, Plus_Jakarta_Sans } from 'next/font/google';
import { AppFrame } from '@/components/layout/AppFrame';
import { SETTINGS_BOOT_SCRIPT, SPLASH_BOOT_SCRIPT } from '@/lib/data/boot';
import { Splash } from '@/components/layout/Splash';
import './globals.css';

const display = Bricolage_Grotesque({ subsets: ['latin'], weight: ['700', '800'], variable: '--font-bricolage', display: 'swap' });
const sans = Plus_Jakarta_Sans({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-jakarta', display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'thrivepal', template: '%s · thrivepal' },
  description: 'Is your Man Matters treatment working? Ask, and get a straight answer. Not medical advice.',
  icons: { icon: '/icon.svg' },
  robots: { index: false },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#fbf7f0',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" data-theme="day" data-discreet="off" suppressHydrationWarning className={`${display.variable} ${sans.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SETTINGS_BOOT_SCRIPT + SPLASH_BOOT_SCRIPT }} />
      </head>
      <body>
        {/* Sign-up, sign-in, Google and sessions are Clerk's; everything else is ours (Postgres + Blob). */}
        <ClerkProvider signInUrl="/sign-in" signUpUrl="/sign-up" afterSignOutUrl="/">
          <Splash />
          <AppFrame>{children}</AppFrame>
        </ClerkProvider>
      </body>
    </html>
  );
}
