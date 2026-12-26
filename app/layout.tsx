import type { Metadata, Viewport } from 'next';
import { Cormorant_Garamond, Hanken_Grotesk } from 'next/font/google';
import './globals.css';

const sans = Hanken_Grotesk({ subsets: ['latin'] });
const serif = Cormorant_Garamond({ subsets: ['latin'], weight: '400', style: ['normal', 'italic'], variable: '--serif' });

export const metadata: Metadata = {
  title: 'Arumbu maayai · send virtual flowers',
  description: 'Make a bouquet, write a note and send it as a link. Free, no sign-up.',
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', interactiveWidget: 'resizes-content' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${sans.className} ${serif.variable}`}>{children}</body>
    </html>
  );
}
