'use client';

import { SITE, whatsappLink } from '@/lib/config';
import { useI18n } from './I18nProvider';
import { InstagramIcon, MailIcon, WhatsAppIcon } from './Icons';
import { Logo } from './Logo';

export function Footer() {
  const { t } = useI18n();
  const links = [
    { href: '#how', label: t.nav.how },
    { href: '#why', label: t.nav.why },
    { href: '#faq', label: t.nav.faq },
    { href: '#waitlist', label: t.forms.waitlist.title },
    { href: '#drive', label: t.nav.drive },
  ];
  const linkCls = 'inline-flex min-h-11 items-center gap-2 hover:text-accent';
  return (
    <footer className="border-t border-line">
      <div className="mx-auto grid max-w-site gap-12 px-5 py-16 sm:px-8 md:grid-cols-[1.5fr_1fr_1fr]">
        <div>
          <Logo className="h-11 text-ink" />
          <p className="mt-4 max-w-xs text-muted">{t.footer.tagline}</p>
        </div>
        <nav aria-label="Footer">
          <h2 className="text-sm font-bold uppercase tracking-widest text-muted">{t.footer.explore}</h2>
          <ul className="mt-4 space-y-1">
            {links.map((l) => (
              <li key={l.href}>
                <a href={l.href} className={linkCls}>
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div>
          <h2 className="text-sm font-bold uppercase tracking-widest text-muted">{t.footer.contact}</h2>
          <ul className="mt-4 space-y-1">
            <li>
              <a href={whatsappLink()} target="_blank" rel="noopener" className={linkCls}>
                <WhatsAppIcon /> {t.footer.whatsapp}
              </a>
            </li>
            <li>
              <a href={`mailto:${SITE.email}`} className={linkCls}>
                <MailIcon /> {SITE.email}
              </a>
            </li>
            <li>
              <a href={SITE.instagramUrl} target="_blank" rel="noopener" className={linkCls}>
                <InstagramIcon /> {SITE.instagramHandle}
              </a>
            </li>
          </ul>
        </div>
      </div>
      <p className="border-t border-line px-5 py-6 text-center text-sm text-muted">{t.footer.rights}</p>
    </footer>
  );
}
