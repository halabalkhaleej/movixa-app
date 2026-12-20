import type { Metadata, Viewport } from 'next';
import { IBM_Plex_Sans_Arabic, Readex_Pro, Space_Grotesk } from 'next/font/google';
import './globals.css';
import { TrackView } from './track-view';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { site } from '@/lib/brand';

const readex = Readex_Pro({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-readex',
  display: 'swap',
});

const plexArabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-plex-arabic',
  display: 'swap',
});

const grotesk = Space_Grotesk({
  subsets: ['latin'],
  weight: ['500', '700'],
  variable: '--font-grotesk',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name} — أفلام ومسلسلات عربية وأجنبية مجانًا`,
    template: `%s · ${site.name}`,
  },
  description: site.description,
  applicationName: site.name,
  openGraph: {
    type: 'website',
    locale: 'ar_AR',
    siteName: site.name,
    title: `${site.name} — أفلام ومسلسلات عربية وأجنبية مجانًا`,
    description: site.description,
  },
  twitter: { card: 'summary_large_image' },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: '#07070b',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className={`${readex.variable} ${plexArabic.variable} ${grotesk.variable}`}>
      <body className="app-ambience noise min-h-screen antialiased">
      <TrackView />
        <Header />
        <main>{children}</main>
        <Footer />
      </body>
    </html>
  );
}
