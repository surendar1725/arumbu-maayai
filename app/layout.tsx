import type { Metadata, Viewport } from 'next';
import { Cormorant_Garamond, Hanken_Grotesk } from 'next/font/google';
import Stats from '../components/Stats';
import './globals.css';

const sans = Hanken_Grotesk({ subsets: ['latin'] });
const serif = Cormorant_Garamond({ subsets: ['latin'], weight: '400', style: ['normal', 'italic'], variable: '--serif' });

export const metadata: Metadata = {
  title: 'Send flowers to someone you love · Arumbu maayai',
  description: 'Pluck a bouquet, add a note and share the link. Free, no sign-up.',
  openGraph: { title: 'Flowers for someone you love 🌷', description: 'Open the link to see them arrive, or pluck a bouquet of your own.' },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', interactiveWidget: 'resizes-content' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${sans.className} ${serif.variable}`}>
        {children}
        <Stats />
      </body>
    </html>
  );
}
