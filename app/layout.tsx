import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import { Fraunces } from 'next/font/google';
import { Goblin_One } from 'next/font/google';
import './globals.css';

const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
  display: 'swap',
});

const fraunces = Fraunces({
  variable: '--font-fraunces',
  subsets: ['latin'],
  display: 'swap',
  axes: ['opsz', 'SOFT', 'WONK'],
});

// Yonda wordmark only — see --font-logo in globals.css
const goblinOne = Goblin_One({
  variable: '--font-goblin',
  subsets: ['latin'],
  weight: '400',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Yndr — Your local guide',
  description: 'Curated location guides for curious travellers.',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Yndr',
  },
};

export const viewport: Viewport = {
  themeColor: '#1a1a1a',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${fraunces.variable} ${goblinOne.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
