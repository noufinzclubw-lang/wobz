'use client';

/**
 * ScrollStory
 * The pinned 800vh story, "From keys in hand to home".
 *
 * - One GSAP ScrollTrigger (scrub 0.5) turns scroll position into progress 0..1
 *   and writes it to lib/progress.ts. The canvas and the text read it from there.
 * - Picks the background: live three.js (ThreeCanvas) or the WebP frames
 *   (FrameCanvas), per STORY_RENDERER in lib/config.ts. With 'three', phones
 *   with 4 GB RAM or less use frames if there are any. If WebGL fails, frames
 *   again, and if there are none, a plain night gradient.
 * - prefers-reduced-motion: no canvas, no pinning, no smooth scroll; the scenes
 *   are ordinary sections with stills (CSS in globals.css).
 */
import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { FRAMES, STORY_RENDERER } from '@/lib/config';
import { progress } from '@/lib/progress';
import { smooth } from '@/lib/scenes';
import FrameCanvas from './FrameCanvas';
import { useI18n } from './I18nProvider';
import { Loader } from './Loader';
import { SceneText } from './SceneText';

// three.js lives in its own chunk, fetched only when the 3D story is used.
const ThreeCanvas = dynamic(() => import('./ThreeCanvas'), { ssr: false });

type Mode = 'pending' | 'three' | 'frames' | 'static' | 'reduced';

const hasFrames = FRAMES.desktop > 0 && FRAMES.mobile > 0;

function pickMode(): Mode {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 'reduced';
  if (STORY_RENDERER === 'frames') return hasFrames ? 'frames' : 'three';
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  if (hasFrames && mem !== undefined && mem <= 4) return 'frames';
  return 'three';
}

export function ScrollStory() {
  const { t } = useI18n();
  const section = useRef<HTMLElement>(null);
  const hint = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<Mode>('pending');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const m = pickMode();
    setMode(m);
    if (m === 'reduced') setReady(true);
    // Never hold the page hostage: reveal after 5 s even on a slow connection.
    const id = setTimeout(() => setReady(true), 5000);
    return () => clearTimeout(id);
  }, []);

  const onReady = useCallback(() => {
    if (bar.current) bar.current.style.transform = 'scaleX(1)';
    setTimeout(() => setReady(true), 150);
  }, []);
  const onLoadProgress = useCallback((f: number) => {
    if (bar.current) bar.current.style.transform = `scaleX(${Math.max(0.15, f)})`;
  }, []);
  const threeFailed = useCallback(() => setMode(hasFrames ? 'frames' : 'static'), []);
  const framesFailed = useCallback(() => {
    setMode('static');
    setReady(true);
  }, []);

  // Scroll -> progress
  useEffect(() => {
    if (mode === 'pending' || mode === 'reduced') return;
    gsap.registerPlugin(ScrollTrigger);
    const proxy = { p: progress.get() };
    const ctx = gsap.context(() => {
      gsap.to(proxy, {
        p: 1,
        ease: 'none',
        onUpdate: () => progress.set(proxy.p),
        scrollTrigger: { trigger: section.current, start: 'top top', end: 'bottom bottom', scrub: 0.5 },
      });
    });
    const unsub = progress.subscribe((p) => {
      if (hint.current) hint.current.style.opacity = String(1 - smooth(0, 0.03, p));
    });
    if (mode === 'static') setReady(true);
    return () => {
      unsub();
      ctx.revert();
    };
  }, [mode]);

  return (
    <section ref={section} className="story" aria-label={t.story.label}>
      <div className="story-stage">
        {mode === 'three' && <ThreeCanvas onReady={onReady} onFail={threeFailed} />}
        {mode === 'frames' && <FrameCanvas onReady={onReady} onFail={framesFailed} onLoadProgress={onLoadProgress} />}
        <div aria-hidden className="story-scrim" />

        <SceneText animate={mode !== 'pending' && mode !== 'reduced'} />

        {/* "Scroll to ride", fades out as soon as the ride starts */}
        <div ref={hint} aria-hidden className="scroll-hint pointer-events-none absolute inset-x-0 bottom-6 flex flex-col items-center gap-2 text-sm font-medium text-ink/80">
          <span className="flex h-9 w-6 justify-center rounded-full border-2 border-ink/60 pt-1.5">
            <span className="scroll-hint-dot h-2 w-1 rounded-full bg-ink" />
          </span>
          {t.story.s1.hint}
        </div>
      </div>

      <Loader ref={bar} ready={ready} />
    </section>
  );
}
