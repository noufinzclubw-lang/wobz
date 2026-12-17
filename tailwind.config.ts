import type { Config } from 'tailwindcss';
import { BRAND } from './lib/brand';

// Brand colours come from lib/brand.ts. Change them there once.
const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        night: BRAND.night,
        ink: BRAND.ink,
        primary: BRAND.primary,
        accent: BRAND.accent,
        panel: BRAND.panel,
        line: BRAND.line,
        muted: BRAND.muted,
      },
      fontFamily: {
        display: ['var(--font-display)', 'var(--font-ml)', 'system-ui', 'sans-serif'],
        body: ['var(--font-body)', 'var(--font-ml)', 'system-ui', 'sans-serif'],
      },
      maxWidth: { site: '1200px' },
    },
  },
  plugins: [],
};

export default config;
