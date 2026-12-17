'use client';

/**
 * Full-screen loader shown while the story background gets ready.
 * Never holds the page hostage: ScrollStory hides it after 5 seconds at most.
 */
import { forwardRef } from 'react';
import { useI18n } from './I18nProvider';
import { Logo } from './Logo';

export const Loader = forwardRef<HTMLDivElement, { ready: boolean }>(function Loader({ ready }, barRef) {
  const { t } = useI18n();
  return (
    <div
      // Only with JS (html.js): without JS nothing would ever hide it.
      className={`fixed inset-0 z-[60] hidden place-items-center bg-night transition-opacity duration-700 [.js_&]:grid ${
        ready ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
      role="status"
      aria-live="polite"
      aria-hidden={ready}
    >
      <div className="flex w-44 flex-col items-center gap-5">
        <Logo className="w-full text-ink" />
        <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
          <div ref={barRef} className="h-full origin-left scale-x-[0.15] bg-accent transition-transform duration-300" />
        </div>
        <span className="sr-only">{t.loader.label}</span>
      </div>
    </div>
  );
});
