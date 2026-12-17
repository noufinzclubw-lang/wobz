import type { Metadata, Viewport } from 'next';
import { Inter, Noto_Sans_Malayalam, Sora } from 'next/font/google';
import { BRAND } from '@/lib/brand';
import { SITE } from '@/lib/config';
import { I18nProvider } from '@/components/I18nProvider';
import { SmoothScroll } from '@/components/SmoothScroll';
import './globals.css';

// Fonts: change them here. --font-display for headings, --font-body for text.
const display = Sora({ subsets: ['latin'], weight: ['600', '700'], variable: '--font-display', display: 'swap' });
const body = Inter({ subsets: ['latin'], variable: '--font-body', display: 'swap' });
// Only fetched by the browser when Malayalam glyphs are on screen.
const malayalam = Noto_Sans_Malayalam({ subsets: ['malayalam'], weight: ['400', '600', '700'], variable: '--font-ml', display: 'swap', preload: false });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: SITE.title,
  description: SITE.description,
  alternates: { canonical: '/' },
  applicationName: SITE.name,
  keywords: ['driver for my car Kochi', 'acting driver Kochi', 'hire driver Kochi', 'call driver Ernakulam', 'airport driver Kochi', 'Wobz'],
  openGraph: {
    type: 'website',
    url: '/',
    siteName: SITE.name,
    title: SITE.title,
    description: SITE.description,
    locale: 'en_IN',
    images: [{ url: '/og.png', width: 1200, height: 630, alt: 'Wobz: Your car. Our driver. Launching in Kochi on 25 December.' }],
  },
  twitter: { card: 'summary_large_image', title: SITE.title, description: SITE.description, images: ['/og.png'] },
};

export const viewport: Viewport = { themeColor: BRAND.night, width: 'device-width', initialScale: 1 };

/** lib/brand.ts as CSS variables: --night, --accent ... */
const brandVars = Object.fromEntries(Object.entries(BRAND).map(([k, v]) => [`--${k}`, v])) as React.CSSProperties;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={`${display.variable} ${body.variable} ${malayalam.variable}`} style={brandVars} suppressHydrationWarning>
      <head>
        {/* Marks JS as available before first paint, so the story can hide scenes 2-8 without a flash.
            Without JS the scenes simply stack as normal sections. */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body className="font-body">
        <I18nProvider>
          <SmoothScroll />
          {children}
        </I18nProvider>
      </body>
    </html>
  );
}
