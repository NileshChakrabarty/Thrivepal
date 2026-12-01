import type { Metadata, Viewport } from 'next';
import { Bricolage_Grotesque, Mukta, Plus_Jakarta_Sans } from 'next/font/google';
import { AppFrame } from '@/components/AppFrame';
import { SETTINGS_BOOT_SCRIPT, SPLASH_BOOT_SCRIPT } from '@/lib/boot';
import { Splash } from '@/components/Splash';
import './globals.css';

const display = Bricolage_Grotesque({ subsets: ['latin'], weight: ['700', '800'], variable: '--font-bricolage', display: 'swap' });
const sans = Plus_Jakarta_Sans({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-jakarta', display: 'swap' });
const mukta = Mukta({ subsets: ['devanagari'], weight: ['400', '600'], variable: '--font-mukta', display: 'swap', preload: false });

export const metadata: Metadata = {
  title: { default: 'thrivepal', template: '%s · thrivepal' },
  description: 'Is your Man Matters treatment working? Ask, and get a straight answer. Not medical advice.',
  icons: { icon: '/icon.svg' },
  robots: { index: false },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#fff8ee',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" data-theme="day" data-discreet="off" suppressHydrationWarning className={`${display.variable} ${sans.variable} ${mukta.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SETTINGS_BOOT_SCRIPT + SPLASH_BOOT_SCRIPT }} />
      </head>
      <body>
        <Splash />
        <AppFrame>{children}</AppFrame>
      </body>
    </html>
  );
}
