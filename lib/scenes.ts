/**
 * The eight scenes of the scroll story, as ranges of scroll progress (0..1).
 * Change timing here: the text, the 3D scene and the frame stills all follow.
 */
export type SceneId = 's1' | 's2' | 's3' | 's4' | 's5' | 's6' | 's7' | 's8';

export const SCENES: { id: SceneId; start: number; end: number }[] = [
  { id: 's1', start: 0, end: 0.12 }, // Hero: your car, our driver
  { id: 's2', start: 0.12, end: 0.25 }, // Late night, keys in hand
  { id: 's3', start: 0.25, end: 0.4 }, // Tap. Book. Done.
  { id: 's4', start: 0.4, end: 0.55 }, // Driver arrives
  { id: 's5', start: 0.55, end: 0.75 }, // The drive (route map draws)
  { id: 's6', start: 0.75, end: 0.85 }, // Home, keys back
  { id: 's7', start: 0.85, end: 0.92 }, // Use cases
  { id: 's8', start: 0.92, end: 1 }, // Launch + countdown
];

/** Part of scene 5 over which the Kochi route draws. */
export const ROUTE_RANGE: [number, number] = [0.57, 0.73];

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Smoothstep between a and b. */
export const smooth = (a: number, b: number, v: number) => {
  const x = clamp01((v - a) / (b - a));
  return x * x * (3 - 2 * x);
};

/** Opacity of scene i at progress p: short fade in at its start, fade out at its end. */
export function sceneOpacity(i: number, p: number) {
  const { start, end } = SCENES[i];
  const fade = Math.min(0.03, (end - start) * 0.3);
  const fadeIn = i === 0 ? 1 : smooth(start, start + fade, p);
  const fadeOut = i === SCENES.length - 1 ? 1 : 1 - smooth(end - fade, end, p);
  return fadeIn * fadeOut;
}

/** Progress at the middle of a scene: used for the reduced-motion stills. */
export const sceneMid = (i: number) => (SCENES[i].start + SCENES[i].end) / 2;
