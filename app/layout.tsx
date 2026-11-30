import type { Metadata, Viewport } from 'next';
import { Geist, Instrument_Serif, JetBrains_Mono, Mukta, Tiro_Devanagari_Hindi } from 'next/font/google';
import { AppFrame } from '@/components/AppFrame';
import { SETTINGS_BOOT_SCRIPT } from '@/lib/settings';
import './globals.css';

const serif = Instrument_Serif({ subsets: ['latin'], weight: '400', style: ['normal', 'italic'], variable: '--font-instrument', display: 'swap' });
const sans = Geist({ subsets: ['latin'], variable: '--font-geist', display: 'swap' });
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-jetbrains', display: 'swap', weight: ['400', '500'] });
const tiro = Tiro_Devanagari_Hindi({ subsets: ['devanagari'], weight: '400', variable: '--font-tiro', display: 'swap', preload: false });
const mukta = Mukta({ subsets: ['devanagari'], weight: ['400', '500'], variable: '--font-mukta', display: 'swap', preload: false });

export const metadata: Metadata = {
  title: { default: 'thrivepal — is it working? Ask your day one.', template: '%s · thrivepal' },
  description: 'A quiet companion for your Man Matters treatment. Concept built for the Mosaic Fellowship. Not medical advice.',
  icons: { icon: '/icon.svg' },
  robots: { index: false },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f4efe6' },
    { media: '(prefers-color-scheme: dark)', color: '#121211' },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" data-theme="system" data-discreet="off" suppressHydrationWarning className={`${serif.variable} ${sans.variable} ${mono.variable} ${tiro.variable} ${mukta.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SETTINGS_BOOT_SCRIPT }} />
      </head>
      <body>
        <AppFrame>{children}</AppFrame>
      </body>
    </html>
  );
}
