'use client';

/**
 * SceneText
 * The eight text scenes of the story, as real HTML in the static page (good for
 * search, AI answer engines and screen readers). Ranges come from lib/scenes.ts.
 *
 * While the story runs, each scene fades in and out with scroll progress; scenes
 * that are not on screen are `inert`, so keyboard focus never lands on hidden links.
 *
 * With reduced motion (or no JS) nothing animates: CSS turns every scene into a
 * normal full-height section over its own still image.
 */
import { useEffect, useRef } from 'react';
import { APP_LINK, BOOK_MESSAGE, FRAMES, SCREENS, TRUST_BADGES, whatsappLink } from '@/lib/config';
import { progress } from '@/lib/progress';
import { ROUTE_RANGE, SCENES, sceneMid, sceneOpacity, smooth } from '@/lib/scenes';
import { Countdown } from './Countdown';
import { useI18n } from './I18nProvider';
import { Arrow, Check, ICON_PATHS, TileIcon, WhatsAppIcon } from './Icons';
import { PhoneMockup } from './PhoneMockup';
import { RouteMap, type RouteMapHandle } from './RouteMap';

const titleCls = 'font-display text-[2.1rem] font-bold leading-[1.08] sm:text-5xl md:text-6xl';
const subCls = 'mt-4 max-w-xl text-lg text-ink/85 sm:text-xl';
const shadow = { textShadow: '0 2px 24px rgba(0,0,0,.45)' };
const phoneCls = 'w-[36vw] max-w-[160px] self-end md:w-[240px] md:max-w-none md:self-auto';

/** Frame at the middle of scene i, from a frame set. */
const stillSrc = (set: 'desktop' | 'mobile', i: number) => {
  const n = FRAMES[set];
  return n ? FRAMES.path(set, Math.round(sceneMid(i) * (n - 1))) : null;
};

function Scene({ index, alt, children, sceneRef }: { index: number; alt: string; children: React.ReactNode; sceneRef: (el: HTMLDivElement | null) => void }) {
  const desk = stillSrc('desktop', index);
  const mob = stillSrc('mobile', index);
  return (
    <div ref={sceneRef} className="scene isolate" data-scene={index + 1}>
      {desk && (
        <picture>
          {mob && <source media={`(max-width: ${FRAMES.mobileBreakpoint - 1}px)`} srcSet={mob} />}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={desk} alt={alt} loading="lazy" decoding="async" className="scene-still absolute inset-0 -z-10 h-full w-full object-cover" />
        </picture>
      )}
      {/* Repeated scrim for the still-image mode */}
      <div aria-hidden className="scene-still story-scrim -z-10" />
      <div data-scene-inner className="relative mx-auto flex h-full w-full max-w-site flex-col px-5 pb-10 pt-24 will-change-transform sm:px-8 md:justify-center md:pt-20">
        {children}
      </div>
    </div>
  );
}

export function SceneText({ animate }: { animate: boolean }) {
  const { t } = useI18n();
  const s = t.story;
  const scenes = useRef<(HTMLDivElement | null)[]>([]);
  const route = useRef<RouteMapHandle>(null);

  useEffect(() => {
    if (!animate) return;
    const els = scenes.current;
    const inners = els.map((el) => el?.querySelector<HTMLElement>('[data-scene-inner]') ?? null);
    const shown: boolean[] = [];

    const unsub = progress.subscribe((p) => {
      els.forEach((el, i) => {
        if (!el) return;
        const o = sceneOpacity(i, p);
        el.style.opacity = String(o);
        el.style.visibility = o < 0.01 ? 'hidden' : 'visible';
        const inner = inners[i];
        if (inner) inner.style.transform = `translate3d(0, ${((1 - o) * 28).toFixed(1)}px, 0)`;
        const on = o > 0.5;
        if (shown[i] !== on) {
          shown[i] = on;
          el.toggleAttribute('inert', !on);
          el.setAttribute('aria-hidden', on ? 'false' : 'true');
        }
      });
      route.current?.setProgress(smooth(ROUTE_RANGE[0], ROUTE_RANGE[1], p));
    });
    return () => {
      unsub();
      els.forEach((el) => {
        el?.removeAttribute('inert');
        el?.removeAttribute('aria-hidden');
        el?.style.removeProperty('opacity');
        el?.style.removeProperty('visibility');
      });
    };
  }, [animate]);

  const set = (i: number) => (el: HTMLDivElement | null) => {
    scenes.current[i] = el;
  };
  const alt = s.stillAlt;
  const useCaseIcons = [ICON_PATHS.plane, ICON_PATHS.rings, ICON_PATHS.mountains, ICON_PATHS.briefcase];

  return (
    <>
      {/* 1. Hero */}
      <Scene index={0} alt={alt[0]} sceneRef={set(0)}>
        <div className="max-w-2xl" style={shadow}>
          <h1 className="font-display text-[2.6rem] font-bold leading-[1.04] sm:text-6xl md:text-7xl">{s.s1.title}</h1>
          <p className={subCls}>{s.s1.sub}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href={whatsappLink(BOOK_MESSAGE)} className="btn btn-primary" target="_blank" rel="noopener">
              {s.s1.book}
              <Arrow />
            </a>
            <a href={APP_LINK} className="btn btn-ghost">
              {s.s1.app}
            </a>
          </div>
        </div>
      </Scene>

      {/* 2. Late night, keys in hand */}
      <Scene index={1} alt={alt[1]} sceneRef={set(1)}>
        <div className="max-w-2xl" style={shadow}>
          <h2 className={titleCls}>{s.s2.title}</h2>
          <p className={subCls}>{s.s2.sub}</p>
        </div>
      </Scene>

      {/* 3. Booking in the app */}
      <Scene index={2} alt={alt[2]} sceneRef={set(2)}>
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="max-w-xl" style={shadow}>
            <h2 className={titleCls}>{s.s3.title}</h2>
            <p className={subCls}>{s.s3.sub}</p>
            <ul className="mt-6 flex flex-wrap gap-2">
              {s.s3.chips.map((c) => (
                <li key={c} className="rounded-full border border-accent/40 bg-accent/10 px-4 py-2 text-sm font-semibold text-accent backdrop-blur">
                  {c}
                </li>
              ))}
            </ul>
          </div>
          <PhoneMockup src={SCREENS.booking} alt={s.s3.phoneAlt} className={phoneCls} />
        </div>
      </Scene>

      {/* 4. Driver arrives (trust badges: lib/config.ts TRUST_BADGES, true claims only) */}
      <Scene index={3} alt={alt[3]} sceneRef={set(3)}>
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="max-w-xl" style={shadow}>
            <h2 className={titleCls}>{s.s4.title}</h2>
            <p className={subCls}>{s.s4.sub}</p>
            <ul className="mt-6 space-y-2">
              {TRUST_BADGES.map((k) => (
                <li key={k} className="flex items-center gap-3 text-base font-medium">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-accent text-night">
                    <Check />
                  </span>
                  {s.s4.badges[k]}
                </li>
              ))}
            </ul>
          </div>
          <PhoneMockup src={SCREENS.driver} alt={s.s4.phoneAlt} className={phoneCls} />
        </div>
      </Scene>

      {/* 5. The drive */}
      <Scene index={4} alt={alt[4]} sceneRef={set(4)}>
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="max-w-xl" style={shadow}>
            <h2 className={titleCls}>{s.s5.title}</h2>
            <p className={subCls}>{s.s5.sub}</p>
          </div>
          <div className="w-full max-w-[300px] rounded-3xl border border-white/10 bg-night/70 p-2 backdrop-blur md:max-w-[400px]">
            <RouteMap ref={route} label={s.s5.mapLabel} places={s.s5.places} />
          </div>
        </div>
      </Scene>

      {/* 6. Home */}
      <Scene index={5} alt={alt[5]} sceneRef={set(5)}>
        <div className="max-w-2xl" style={shadow}>
          <h2 className={titleCls}>{s.s6.title}</h2>
          <p className={subCls}>{s.s6.sub}</p>
        </div>
      </Scene>

      {/* 7. Every kind of trip */}
      <Scene index={6} alt={alt[6]} sceneRef={set(6)}>
        <h2 className={`${titleCls} max-w-2xl`} style={shadow}>
          {s.s7.title}
        </h2>
        <ul className="mt-6 grid max-w-3xl grid-cols-2 gap-3 sm:gap-4">
          {s.s7.cards.map((c, i) => (
            <li key={c.title} className="rounded-2xl border border-white/10 bg-night/75 p-4 backdrop-blur sm:p-5">
              <TileIcon d={useCaseIcons[i]} />
              <h3 className="mt-3 text-base font-semibold sm:text-lg">{c.title}</h3>
              <p className="mt-1 text-sm text-muted">{c.body}</p>
            </li>
          ))}
        </ul>
      </Scene>

      {/* 8. Launch */}
      <Scene index={7} alt={alt[7]} sceneRef={set(7)}>
        <div className="max-w-2xl" style={shadow}>
          <h2 className={titleCls}>{s.s8.title}</h2>
          <p className={subCls}>{s.s8.sub}</p>
          <div className="mt-7">
            <Countdown />
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#waitlist" className="btn btn-primary">
              {s.s8.waitlist}
            </a>
            <a href={whatsappLink(BOOK_MESSAGE)} className="btn btn-ghost" target="_blank" rel="noopener">
              <WhatsAppIcon />
              {s.s8.whatsapp}
            </a>
            <a href="#drive" className="btn btn-ghost">
              {s.s8.driver}
            </a>
          </div>
        </div>
      </Scene>
    </>
  );
}

export const SCENE_COUNT = SCENES.length;
