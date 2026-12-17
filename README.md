# Wobz — story-driven scroll website

Next.js (App Router) + Tailwind CSS + GSAP ScrollTrigger + Lenis + three.js.
A pinned, 800vh scroll story ("From keys in hand to home") followed by How it works,
Reels, Why Wobz, FAQ, waitlist and driver sign-up forms. Static export: no server needed.

## 1. Run it

```bash
npm install
npm run dev          # http://localhost:3000
npm run build        # writes the static site to /out — upload that folder to any host
```

Needs Node.js 18.18 or newer. Out of the box the story background is a **live three.js
night drive**, so the site works before you have any frames or video.

### In Antigravity
Open this folder as the workspace and ask the agent:
> Run `npm install` then `npm run dev`, open http://localhost:3000 and fix anything that errors.

## 2. Make it yours (in this order)

| What | Where |
|---|---|
| Brand colours | `lib/brand.ts` (one place; Tailwind, CSS and the 3D scene all use it) |
| Domain, WhatsApp number, email, Instagram, app store links | `lib/config.ts` → `SITE` |
| Logo | replace `public/brand/wobz-logo.svg` (keep the file name). It is drawn as a one-colour mask in the text colour; if the new logo has a different shape, set `LOGO_ASPECT` in `components/Logo.tsx` |
| App screenshots | replace `public/screens/booking.png`, `driver.png`, `tracking.png`, `add-vehicle.png` (portrait, ~540×1170) |
| Trust badges in scene 4 | `lib/config.ts` → `TRUST_BADGES` — **keep only claims that are true** |
| All words (English) | `i18n/en.json` |
| All words (Malayalam) | `i18n/ml.json` — have a native speaker check it before launch |
| Fonts | `app/layout.tsx` (Sora + Inter + Noto Sans Malayalam by default) |
| Reels | `public/reels/reel-1.mp4` … `reel-4.mp4` + `.jpg` posters |
| Social preview image | `public/og.png` (1200×630) |
| Forms | leave `FORM_ENDPOINT` empty → submissions open WhatsApp pre-filled; or paste a Formspree / Google Apps Script URL |

Placeholder logo, screenshots and OG image are included so the page renders; replace them all.

## 3. Story background: live 3D or frames

`lib/config.ts` → `STORY_RENDERER`

- **`'three'`** (default): `lib/wobzScene.ts` renders the night drive live with three.js. Small download,
  sharp at any size. three.js is code-split and only loads for the story.
- **`'frames'`**: a WebP image sequence on a `<canvas>`. Smoothest on cheap phones.

### Get frames from the three.js scene
1. `npm run dev`, open **http://localhost:3000/render/** in Chrome or Edge.
2. Drag the preview slider to check each scene (or open `/render/?p=0.6` to jump to a moment). Pick *Desktop 1600 × 900* → **Export**.
3. Unzip into `public/frames/desktop/`. Switch to *Mobile 900 × 1600* → Export → unzip into `public/frames/mobile/`.
4. `npm run frames` → paste the two counts into `FRAMES` in `lib/config.ts`.
5. Set `STORY_RENDERER = 'frames'`, or leave `'three'`: phones with 4 GB RAM or less automatically use the frames.

### Or get frames from a video
```bash
ffmpeg -i wobz-story.mp4 -vf "fps=24,scale=1600:-2" -c:v libwebp -quality 72 public/frames/desktop/frame_%04d.webp
ffmpeg -i wobz-story-vertical.mp4 -vf "fps=18,scale=900:-2" -c:v libwebp -quality 68 public/frames/mobile/frame_%04d.webp
npm run frames
```
Keep desktop under ~40 MB and mobile under ~15 MB in total.

## 4. How the code fits together

```
app/
  layout.tsx        fonts, metadata, Open Graph, brand CSS variables, language + smooth scroll
  page.tsx          page order + skip link + JSON-LD
  sitemap.ts, robots.ts
  render/           frame exporter tool (noindex)
components/
  ScrollStory.tsx   800vh section, ScrollTrigger → progress store, picks 3D or frames, reduced-motion version
  FrameCanvas.tsx   image-sequence canvas: preload 30, lazy-load rest, cover-fit, devicePixelRatio
  ThreeCanvas.tsx   live three.js canvas, renders only while on screen, falls back if WebGL fails
  SceneText.tsx     the 8 HTML text scenes + fade logic
  PhoneMockup.tsx   phone frame for screenshots
  RouteMap.tsx      SVG Kochi map, route draws with stroke-dashoffset
  Countdown.tsx     live countdown to 25 Dec 2026 (IST)
  Nav, Sections (What is Wobz, How it works, Reels, Why Wobz, FAQ), Forms, Footer, Loader, JsonLd
lib/
  scenes.ts         the 8 scene ranges (0–0.12, 0.12–0.25 …) — change timing here
  wobzScene.ts      the three.js scene (road, lights, bridge, car, keys, driver, route, home)
  config.ts, brand.ts, progress.ts
i18n/  en.json, ml.json
```

Scroll progress is kept in a tiny store (`lib/progress.ts`), not React state, so React does not
re-render 60 times a second; canvas and text update the DOM directly.

## 5. SEO, AIO, GEO, accessibility (already built in)

- One H1 (scene 1), H2 per scene and section; all story text is real HTML in the static file.
- "What is Wobz?" plain-language paragraph straight after the story.
- JSON-LD graph: Organization, LocalBusiness (Kochi, Kerala), MobileApplication, FAQPage.
- `sitemap.xml`, `robots.txt` (blocks `/render/`), Open Graph + Twitter cards, canonical URL.
- `prefers-reduced-motion`: no canvas, no smooth scroll; scenes become normal sections with stills.
- Focus outlines, skip link, 44px+ touch targets, hidden scenes are `inert`, labelled forms.

## 6. Before launch

- [ ] Real logo, screenshots, colours, phone number, domain
- [ ] Trust badges and FAQ answers match what the app really does
- [ ] Malayalam copy checked by a native speaker
- [ ] Test on a mid-range Android phone on 4G and on an iPhone
- [ ] Lighthouse (mobile): aim for Performance 85+ — if lower, switch to `'frames'` with smaller files

## 7. Notes on this folder

- `public/frames/` already holds frames exported from the three.js scene (240 desktop, 180 mobile, about 12 MB together). Re-export them whenever you change `lib/wobzScene.ts`.
- Reels: a reel plays only if its `.mp4` exists when you run `npm run build`; otherwise its poster shows.
- `_previous-version/` is the earlier build of this site (Next 16 / Tailwind 4), kept for reference. The old `src/` folder is still at the root: Next.js ignores it because `app/` exists, and `tsconfig.json` excludes it. Both can be deleted.
- Old `.webp` copies in `public/screens/` and `public/reels/` are unused and can be deleted.
