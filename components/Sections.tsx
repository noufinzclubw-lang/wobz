'use client';

/**
 * Sections after the story: What is Wobz, How it works, Reels, Why Wobz, FAQ.
 * (Forms.tsx and Footer.tsx hold the rest.)
 */
import { useEffect, useRef } from 'react';
import { REELS, SCREENS, SITE } from '@/lib/config';
import { useI18n } from './I18nProvider';
import { ICON_PATHS, InstagramIcon, TileIcon } from './Icons';
import { PhoneMockup } from './PhoneMockup';

/** Plain-language definition right after the story, for people and AI answer engines. */
export function WhatIs() {
  const { t } = useI18n();
  return (
    <section aria-labelledby="what-is" className="border-y border-line bg-panel">
      <div className="mx-auto max-w-4xl px-5 py-16 sm:px-8 md:py-20">
        <h2 id="what-is" className="font-display text-2xl font-bold sm:text-3xl">
          {t.whatIs.title}
        </h2>
        <p className="mt-4 text-lg leading-relaxed text-ink/85">{t.whatIs.body}</p>
      </div>
    </section>
  );
}

export function HowItWorks() {
  const { t } = useI18n();
  const shots = [SCREENS.addVehicle, SCREENS.booking, SCREENS.tracking];
  return (
    <section id="how" aria-labelledby="how-title" className="mx-auto max-w-site px-5 py-24 sm:px-8 md:py-32">
      <h2 id="how-title" className="h2-section">
        {t.how.title}
      </h2>
      <p className="mt-3 text-lg text-muted">{t.how.sub}</p>
      <ol className="mt-14 grid gap-14 md:grid-cols-3 md:gap-8">
        {t.how.steps.map((step, i) => (
          <li key={step.title} className="flex flex-col items-center text-center">
            <PhoneMockup src={shots[i]} alt={step.alt} className="w-[220px]" />
            <span className="mt-8 grid h-10 w-10 place-items-center rounded-full bg-accent font-display font-bold text-night" aria-hidden>
              {i + 1}
            </span>
            <h3 className="mt-4 font-display text-xl font-semibold">{step.title}</h3>
            <p className="mt-2 max-w-xs text-muted">{step.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

/**
 * Vertical reel cards. A reel whose .mp4 exists (checked at build time, see
 * app/page.tsx) plays muted while on screen; otherwise its poster shows.
 */
export function Reels({ hasVideo }: { hasVideo: boolean[] }) {
  const { t } = useI18n();
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const videos = list.current?.querySelectorAll('video');
    if (!videos?.length || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          const v = e.target as HTMLVideoElement;
          if (e.isIntersecting) v.play().catch(() => {});
          else v.pause();
        }),
      { threshold: 0.5 },
    );
    videos.forEach((v) => io.observe(v));
    return () => io.disconnect();
  }, []);

  return (
    <section aria-labelledby="reels-title" className="bg-panel py-24 md:py-32">
      <div className="mx-auto max-w-site px-5 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <h2 id="reels-title" className="h2-section">
              {t.reels.title}
            </h2>
            <p className="mt-3 text-lg text-muted">{t.reels.sub}</p>
          </div>
          <a href={SITE.instagramUrl} target="_blank" rel="noopener" className="btn btn-ghost">
            <InstagramIcon />
            {t.reels.follow}
          </a>
        </div>
        <ul ref={list} className="-mx-5 mt-12 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-4 md:mx-0 md:grid md:grid-cols-4 md:overflow-visible md:px-0">
          {REELS.map((r, i) => {
            const label = t.reels.items[r.key];
            return (
              <li key={r.key} className="w-[62vw] max-w-[280px] shrink-0 snap-start md:w-auto md:max-w-none">
                <a href={SITE.instagramUrl} target="_blank" rel="noopener" aria-label={label} className="group relative block aspect-[9/16] overflow-hidden rounded-3xl border border-white/10 bg-night">
                  {hasVideo[i] ? (
                    <video src={r.video} poster={r.poster} muted loop playsInline preload="none" aria-hidden className="h-full w-full object-cover" />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={r.poster} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                  )}
                  <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-night/90 to-transparent p-4 pt-12 text-sm font-medium" aria-hidden>
                    {label.replace(/^[^:]+:\s*/, '')}
                  </span>
                  <span className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-night/70 backdrop-blur" aria-hidden>
                    <InstagramIcon />
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

export function WhyWobz() {
  const { t } = useI18n();
  const icons = [ICON_PATHS.car, ICON_PATHS.badge, ICON_PATHS.receipt, ICON_PATHS.moon, ICON_PATHS.plane, ICON_PATHS.pin];
  return (
    <section id="why" aria-labelledby="why-title" className="mx-auto max-w-site px-5 py-24 sm:px-8 md:py-32">
      <h2 id="why-title" className="h2-section">
        {t.why.title}
      </h2>
      <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {t.why.items.map((item, i) => (
          <li key={item.title} className="rounded-3xl border border-line bg-panel p-7">
            <TileIcon d={icons[i]} size="lg" />
            <h3 className="mt-5 font-display text-xl font-semibold">{item.title}</h3>
            <p className="mt-2 text-muted">{item.body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Faq() {
  const { t } = useI18n();
  return (
    <section id="faq" aria-labelledby="faq-title" className="border-t border-line bg-panel">
      <div className="mx-auto max-w-3xl px-5 py-24 sm:px-8 md:py-32">
        <h2 id="faq-title" className="h2-section">
          {t.faq.title}
        </h2>
        <div className="mt-10 divide-y divide-line border-y border-line">
          {t.faq.items.map((f) => (
            <details key={f.q} className="group">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 py-5 text-lg font-semibold">
                <h3 className="font-body text-lg font-semibold tracking-normal">{f.q}</h3>
                <span className="faq-icon grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/20 text-accent transition-transform" aria-hidden>
                  +
                </span>
              </summary>
              <p className="pb-6 pr-12 text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
