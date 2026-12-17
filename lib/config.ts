/**
 * Site settings. Everything marked TODO is a placeholder: replace it before launch.
 */

export const SITE = {
  name: 'Wobz',
  /** Public URL: canonical links, sitemap, Open Graph. No trailing slash. TODO */
  url: 'https://wobz.in',
  title: 'Wobz - Hire a driver for your own car in Kochi',
  description:
    'Wobz sends a trusted driver to drive your own car in Kochi, Kerala: late nights, airport runs and long trips. Launching 25 December 2026.',

  /** Launch moment, Indian Standard Time (drives the countdown). */
  launchISO: '2026-12-25T00:00:00+05:30',

  /** WhatsApp number, international format, digits only. TODO */
  whatsapp: '91XXXXXXXXXX',
  /** TODO */
  email: 'hello@wobz.in',
  /** TODO */
  instagramUrl: 'https://www.instagram.com/wobz.in',
  instagramHandle: '@wobz.in',
  /** Store links. Leave empty and "Get the app" scrolls to the waitlist. TODO */
  playStoreUrl: '',
  appStoreUrl: '',
} as const;

/**
 * Where the two forms send their data.
 * Empty: the form opens WhatsApp with the details pre-filled (works on any static host).
 * Or paste a Formspree URL (https://formspree.io/f/xxxx) or a Google Apps Script web-app URL;
 * the form then POSTs JSON to it.
 */
export const FORM_ENDPOINT = '';

/**
 * What draws the story background.
 *  'three'  : live three.js night drive (lib/wobzScene.ts). Default.
 *  'frames' : WebP image sequence from /public/frames (smoothest on cheap phones).
 * With 'three', phones reporting 4 GB RAM or less use the frames automatically,
 * if there are any.
 */
export const STORY_RENDERER: 'three' | 'frames' = 'three';

/**
 * Frame counts in /public/frames/desktop and /public/frames/mobile.
 * Run `npm run frames` after adding or replacing frames and paste the numbers here.
 * Files are named frame_0001.webp, frame_0002.webp ...
 */
export const FRAMES = {
  desktop: 240,
  mobile: 180,
  /** Frames loaded before the story is shown; the rest load in the background. */
  preload: 30,
  /** Below this viewport width the mobile set is used. */
  mobileBreakpoint: 768,
  path: (set: 'desktop' | 'mobile', i: number) => `/frames/${set}/frame_${String(i + 1).padStart(4, '0')}.webp`,
};

/**
 * Trust badges in scene 4. Each key is a line in i18n (story.s4.badges).
 * KEEP ONLY CLAIMS THAT ARE TRUE TODAY. Add 'verified' or 'insured' only once
 * every driver really is background-verified / every trip really is insured.
 */
export const TRUST_BADGES: Array<'ownCar' | 'bookedInApp' | 'tracked' | 'fareUpfront' | 'verified' | 'insured'> = [
  'ownCar',
  'bookedInApp',
  'tracked',
];

/**
 * Instagram reels: drop reel-1.mp4 ... reel-4.mp4 and matching .jpg posters into /public/reels.
 * A reel without its .mp4 shows the poster only (checked when the site is built).
 */
export const REELS = [
  { key: 'r1', video: '/reels/reel-1.mp4', poster: '/reels/reel-1.jpg' },
  { key: 'r2', video: '/reels/reel-2.mp4', poster: '/reels/reel-2.jpg' },
  { key: 'r3', video: '/reels/reel-3.mp4', poster: '/reels/reel-3.jpg' },
  { key: 'r4', video: '/reels/reel-4.mp4', poster: '/reels/reel-4.jpg' },
] as const;

/** App screenshots (portrait, about 540 x 1170). Replace the files, keep the names. */
export const SCREENS = {
  booking: '/screens/booking.png',
  driver: '/screens/driver.png',
  tracking: '/screens/tracking.png',
  addVehicle: '/screens/add-vehicle.png',
};

/** wa.me link, optionally with a pre-filled message. */
export function whatsappLink(message?: string) {
  const base = `https://wa.me/${SITE.whatsapp}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

/** "Get the app": the store if live, otherwise the waitlist. */
export const APP_LINK = SITE.playStoreUrl || SITE.appStoreUrl || '#waitlist';

export const BOOK_MESSAGE = "Hi Wobz, I'd like to book a driver in Kochi.";
