/**
 * Brand colours: the one place to change them.
 * Tailwind (tailwind.config.ts), the CSS variables (app/layout.tsx) and the
 * three.js night drive (lib/wobzScene.ts) all read from here.
 *
 * Use 6-digit hex values so Tailwind opacity modifiers (bg-night/70) keep working.
 */
export const BRAND = {
  /** Page background: Kochi at night */
  night: '#0b0f1a',
  /** Main text */
  ink: '#f5f7fa',
  /** Logo navy */
  primary: '#1b2a4a',
  /** Wobz mint: buttons, highlights, the route line */
  accent: '#3ddc97',
  /** Cards and alternate section background */
  panel: '#121829',
  /** Hairlines and borders */
  line: '#232b3d',
  /** Secondary text (passes AA on night and panel) */
  muted: '#aeb8cc',
  /** Warm light: streetlights, windows at home */
  warm: '#ffb547',
} as const;

export type BrandColor = keyof typeof BRAND;
