
import type { Metadata, Viewport } from 'next';
import { BRAND } from '@/lib/brand';
import { SITE } from '@/lib/config';
import { I18nProvider } from '@/components/I18nProvider';
import { SmoothScroll } from '@/components/SmoothScroll';
import './globals.css';

// Font configuration without external Google Fonts requests.
// Uses system fonts to ensure reliable Vercel production builds.
const fontStyles = {
  '--font-display': '"Arial", sans-serif',
  '--font-body': '"Arial", sans-serif',
  '--font-ml': '"Noto Sans Malayalam", "Nirmala UI", sans-serif',
} as React.CSSProperties;

// Website metadata
export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),

  title: SITE.title,
  description: SITE.description,

  alternates: {
    canonical: '/',
  },

  applicationName: SITE.name,

  keywords: [
    'driver for my car Kochi',
    'acting driver Kochi',
    'hire driver Kochi',
    'call driver Ernakulam',
    'airport driver Kochi',
    'Wobz',
  ],

  openGraph: {
    type: 'website',
    url: '/',
    siteName: SITE.name,
    title: SITE.title,
    description: SITE.description,
    locale: 'en_IN',

    images: [
      {
        url: '/og.png',
        width: 1200,
        height: 630,
        alt: 'Wobz: Your car. Our driver. Launching in Kochi on 25 December.',
      },
    ],
  },

  twitter: {
    card: 'summary_large_image',
    title: SITE.title,
    description: SITE.description,
    images: ['/og.png'],
  },
};

// Responsive viewport configuration
export const viewport: Viewport = {
  themeColor: BRAND.night,
  width: 'device-width',
  initialScale: 1,
};

// Convert brand configuration into CSS variables
const brandVars = Object.fromEntries(
  Object.entries(BRAND).map(([k, v]) => [`--${k}`, v])
) as React.CSSProperties;

// Root application layout
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en-IN"
      className="font-body"
      style={{
        ...brandVars,
        ...fontStyles,
      }}
      suppressHydrationWarning
    >
      <head>
        {/* Enable JavaScript class before first paint */}
        <script
          dangerouslySetInnerHTML={{
            __html: "document.documentElement.classList.add('js')",
          }}
        />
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
