'use client';

/**
 * FrameCanvas
 * Full-screen <canvas> showing one frame of a WebP image sequence for the
 * current scroll progress.
 *
 * - Mobile set below FRAMES.mobileBreakpoint, desktop set above.
 * - Preloads the first FRAMES.preload frames, then calls onReady; the rest
 *   load in the background, four at a time.
 * - If the wanted frame has not arrived yet, draws the nearest loaded one.
 * - Draws with object-fit: cover maths at devicePixelRatio (capped at 2).
 */
import { useEffect, useRef } from 'react';
import { FRAMES } from '@/lib/config';
import { progress } from '@/lib/progress';

type Props = {
  onReady: () => void;
  onFail: () => void;
  /** 0..1 share of the preload batch that has arrived, for the loader bar. */
  onLoadProgress?: (fraction: number) => void;
};

type Set = 'desktop' | 'mobile';

export default function FrameCanvas({ onReady, onFail, onLoadProgress }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return onFail();

    let frames: (HTMLImageElement | null)[] = [];
    let count = 0;
    let set: Set | null = null;
    let wanted = 0;
    let drawn = -1;
    let token = { cancelled: false };
    let raf = 0;

    const draw = (index: number) => {
      let img = frames[index];
      for (let d = 1; !img && d < count; d++) img = frames[index - d] || frames[index + d] || null;
      if (!img) return;
      const cw = canvas.width;
      const ch = canvas.height;
      const s = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
      const w = img.naturalWidth * s;
      const h = img.naturalHeight * s;
      ctx.drawImage(img, (cw - w) / 2, (ch - h) / 2, w, h);
      drawn = frames[index] ? index : -1;
    };

    const onProgress = (p: number) => {
      if (!count) return;
      wanted = Math.min(count - 1, Math.max(0, Math.round(p * (count - 1))));
      if (wanted !== drawn && !raf) {
        raf = requestAnimationFrame(() => {
          raf = 0;
          draw(wanted);
        });
      }
    };

    const load = (s: Set, i: number, t: { cancelled: boolean }) =>
      new Promise<boolean>((resolve) => {
        const img = new Image();
        img.decoding = 'async';
        img.src = FRAMES.path(s, i);
        img
          .decode()
          .then(() => {
            if (t.cancelled) return resolve(false);
            frames[i] = img;
            if (i === wanted && drawn !== i) draw(i);
            resolve(true);
          })
          .catch(() => resolve(false));
      });

    const start = () => {
      const next: Set = window.innerWidth < FRAMES.mobileBreakpoint ? 'mobile' : 'desktop';
      if (next === set) return;
      token.cancelled = true;
      const t = (token = { cancelled: false });
      set = next;
      count = FRAMES[next];
      frames = new Array(count).fill(null);
      drawn = -1;
      if (!count) return onFail();

      const first = Math.min(FRAMES.preload, count);
      let done = 0;
      let ok = 0;
      Promise.all(
        Array.from({ length: first }, (_, i) =>
          load(next, i, t).then((good) => {
            done++;
            if (good) ok++;
            onLoadProgress?.(done / first);
          }),
        ),
      ).then(() => {
        if (t.cancelled) return;
        if (!ok) return onFail(); // no frames on the server
        onProgress(progress.get());
        draw(wanted);
        onReady();
        let n = first;
        const worker = async () => {
          while (n < count && !t.cancelled) await load(next, n++, t);
        };
        for (let k = 0; k < 4; k++) worker();
      });
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
      ctx.imageSmoothingQuality = 'high';
      draw(wanted);
    };

    start();
    resize();
    const unsub = progress.subscribe(onProgress);
    const onResize = () => {
      start();
      resize();
    };
    window.addEventListener('resize', onResize);
    return () => {
      token.cancelled = true;
      cancelAnimationFrame(raf);
      unsub();
      window.removeEventListener('resize', onResize);
    };
  }, [onReady, onFail, onLoadProgress]);

  return <canvas ref={ref} className="story-canvas" aria-hidden="true" />;
}
