'use client';

/**
 * ThreeCanvas
 * Live three.js night drive (lib/wobzScene.ts) on a full-screen canvas.
 *
 * - three.js is code-split: it loads only when this component mounts.
 * - Draws on demand: only when scroll progress changes or the size changes,
 *   and only while the canvas is on screen.
 * - If WebGL is missing or the context is lost, calls onFail so ScrollStory
 *   can switch to frames (or the plain gradient).
 */
import { useEffect, useRef } from 'react';
import { progress } from '@/lib/progress';
import type { WobzScene } from '@/lib/wobzScene';

type Props = { onReady: () => void; onFail: () => void };

export default function ThreeCanvas({ onReady, onFail }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let scene: WobzScene | null = null;
    let disposed = false;
    let failed = false;
    let raf = 0;
    let onScreen = true;
    const cleanups: (() => void)[] = [];

    const fail = () => {
      if (failed || disposed) return;
      failed = true;
      onFail();
    };

    const draw = () => {
      raf = 0;
      if (scene && onScreen) scene.render(progress.get());
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(draw);
    };

    const size = () => {
      if (!scene) return;
      const w = canvas.clientWidth;
      const dpr = Math.min(window.devicePixelRatio || 1, w < 768 ? 1.5 : 1.75);
      scene.resize(w, canvas.clientHeight, dpr);
      schedule();
    };

    import('@/lib/wobzScene')
      .then(({ createWobzScene }) => {
        if (disposed) return;
        try {
          scene = createWobzScene(canvas, { antialias: (window.devicePixelRatio || 1) < 2 });
        } catch {
          fail();
          return;
        }
        size();
        // First frame compiles the shaders; report ready once it is on screen.
        scene.render(progress.get());
        requestAnimationFrame(() => !disposed && onReady());

        const ro = new ResizeObserver(size);
        ro.observe(canvas);
        const io = new IntersectionObserver(([e]) => {
          onScreen = e.isIntersecting;
          if (onScreen) schedule();
        });
        io.observe(canvas);
        const unsub = progress.subscribe(schedule);
        const lost = (e: Event) => {
          e.preventDefault();
          fail();
        };
        canvas.addEventListener('webglcontextlost', lost);
        cleanups.push(() => ro.disconnect(), () => io.disconnect(), unsub, () => canvas.removeEventListener('webglcontextlost', lost));
      })
      .catch(fail);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      cleanups.forEach((c) => c());
      scene?.dispose();
    };
  }, [onReady, onFail]);

  return <canvas ref={ref} className="story-canvas" aria-hidden="true" />;
}
