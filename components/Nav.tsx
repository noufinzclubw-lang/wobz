'use client';

/**
 * Fixed top bar: logo, section links, English / Malayalam switch and "Get the app".
 * Below md the links fold into a menu panel (Escape closes it).
 */
import { useEffect, useState } from 'react';
import { APP_LINK } from '@/lib/config';
import { useI18n } from './I18nProvider';
import { Logo } from './Logo';

export function Nav() {
  const { t, toggle } = useI18n();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const links = [
    { href: '#how', label: t.nav.how },
    { href: '#why', label: t.nav.why },
    { href: '#faq', label: t.nav.faq },
    { href: '#drive', label: t.nav.drive },
  ];

  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${scrolled || open ? 'border-b border-line bg-night/85 backdrop-blur-md' : 'bg-transparent'}`}>
      <nav className="mx-auto flex h-16 max-w-site items-center gap-4 px-5 sm:px-8 md:h-[72px]" aria-label="Main">
        <a href="#top" className="flex min-h-11 items-center" aria-label={t.nav.home}>
          <Logo className="h-9 text-ink md:h-10" />
        </a>

        <ul className="ml-auto hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <li key={l.href}>
              <a href={l.href} className="inline-flex min-h-11 items-center rounded-full px-4 text-sm font-medium text-ink/85 hover:text-ink">
                {l.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="ml-auto flex items-center gap-2 md:ml-2">
          <button type="button" onClick={toggle} title={t.meta.switchLabel} className="inline-flex min-h-11 items-center rounded-full border border-white/20 px-3.5 text-sm font-semibold hover:border-ink">
            <span lang={t.meta.switchTo === 'English' ? 'en' : 'ml'}>{t.meta.switchTo}</span>
          </button>
          <a href={APP_LINK} className="btn btn-primary hidden !min-h-11 !py-2 text-sm sm:inline-flex">
            {t.nav.getApp}
          </a>
          <button
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/20 md:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? t.nav.close : t.nav.menu}
            onClick={() => setOpen((o) => !o)}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              {open ? <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" /> : <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />}
            </svg>
          </button>
        </div>
      </nav>

      {open && (
        <div id="mobile-menu" className="border-t border-line px-5 pb-6 pt-2 md:hidden">
          <ul className="flex flex-col">
            {links.map((l) => (
              <li key={l.href}>
                <a href={l.href} onClick={() => setOpen(false)} className="flex min-h-12 items-center text-lg font-medium">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
          <a href={APP_LINK} onClick={() => setOpen(false)} className="btn btn-primary mt-4 w-full">
            {t.nav.getApp}
          </a>
        </div>
      )}
    </header>
  );
}

/** Skip link: first focusable thing on the page. */
export function SkipLink() {
  const { t } = useI18n();
  return (
    <a href="#main" className="btn btn-primary fixed left-3 top-3 z-[70] -translate-y-24 focus:translate-y-0">
      {t.nav.skip}
    </a>
  );
}
