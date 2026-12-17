'use client';

/**
 * Live countdown to launch: 25 December 2026, 00:00 IST (SITE.launchISO).
 * Shows dashes in the static HTML and on first paint (never a stale time),
 * then ticks every second. After launch it shows the "live" line instead.
 */
import { useEffect, useState } from 'react';
import { SITE } from '@/lib/config';
import { useI18n } from './I18nProvider';

const target = new Date(SITE.launchISO).getTime();

function split(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), minutes: Math.floor((s % 3600) / 60), seconds: s % 60 };
}

export function Countdown() {
  const { t } = useI18n();
  const [left, setLeft] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setLeft(target - Date.now());
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  if (left !== null && left <= 0) {
    return <p className="font-display text-2xl font-semibold text-accent">{t.story.s8.live}</p>;
  }

  const parts = left === null ? null : split(left);
  const units = ['days', 'hours', 'minutes', 'seconds'] as const;

  return (
    // No aria-live on purpose: announcing every second would be noisy.
    <div role="timer" aria-label={t.story.s8.countdownLabel} className="flex gap-2 sm:gap-3">
      {units.map((u) => (
        <div key={u} className="min-w-[4.25rem] rounded-2xl border border-white/10 bg-night/60 px-3 py-3 text-center backdrop-blur sm:min-w-[5.25rem]">
          <span className="block font-display text-3xl font-bold tabular-nums sm:text-4xl">{parts ? String(parts[u]).padStart(2, '0') : '--'}</span>
          <span className="mt-1 block text-xs font-medium uppercase tracking-wider text-muted">{t.story.s8.units[u]}</span>
        </div>
      ))}
    </div>
  );
}
