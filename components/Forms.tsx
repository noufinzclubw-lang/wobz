'use client';

/**
 * Waitlist form and driver sign-up form.
 *
 * Static site, no server. On submit:
 *  - FORM_ENDPOINT set (Formspree, Google Apps Script ...): POST JSON to it;
 *  - FORM_ENDPOINT empty: open WhatsApp with the details pre-filled.
 */
import { useState } from 'react';
import { FORM_ENDPOINT, whatsappLink } from '@/lib/config';
import { useI18n } from './I18nProvider';

const AREAS = ['Kakkanad', 'Edappally', 'Vyttila', 'Palarivattom', 'Kaloor', 'Kadavanthra', 'Panampilly Nagar', 'Marine Drive', 'Fort Kochi', 'Thrippunithura', 'Aluva', 'Kalamassery', 'Maradu', 'Thevara'];

type Field =
  | { name: string; label: string; type: 'text' | 'tel' | 'number'; hint?: string; list?: string; autoComplete?: string }
  | { name: string; label: string; type: 'select'; options: string[] };

type Status = 'idle' | 'sending' | 'done' | 'error';

/** Indian mobile: optional +91 / 0, then 10 digits starting 6-9. */
const normalisePhone = (v: string) => v.replace(/[\s-]/g, '').replace(/^(\+?91|0)(?=\d{10}$)/, '');
const validPhone = (v: string) => /^[6-9]\d{9}$/.test(normalisePhone(v));

function LeadForm({ id, kind, title, sub, submit, fields }: { id: string; kind: string; title: string; sub: string; submit: string; fields: Field[] }) {
  const { t } = useI18n();
  const [status, setStatus] = useState<Status>('idle');
  const [phoneError, setPhoneError] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form)) as Record<string, string>;
    if (!validPhone(data.phone)) {
      setPhoneError(true);
      form.querySelector<HTMLInputElement>('[name="phone"]')?.focus();
      return;
    }
    setPhoneError(false);
    data.phone = normalisePhone(data.phone);

    if (!FORM_ENDPOINT) {
      const lines = fields.map((f) => `${f.label}: ${data[f.name] || '-'}`).join('\n');
      window.open(whatsappLink(`Wobz ${kind}\n${lines}`), '_blank', 'noopener');
      setStatus('done');
      return;
    }
    try {
      setStatus('sending');
      const res = await fetch(FORM_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ form: kind, ...data, submittedAt: new Date().toISOString() }),
      });
      setStatus(res.ok ? 'done' : 'error');
      if (res.ok) form.reset();
    } catch {
      setStatus('error');
    }
  }

  return (
    <div id={id} className="scroll-mt-24 rounded-3xl border border-line bg-panel p-6 sm:p-9">
      <h2 className="font-display text-2xl font-bold sm:text-3xl">{title}</h2>
      <p className="mt-2 text-muted">{sub}</p>

      <form onSubmit={onSubmit} className="mt-8 grid gap-5" noValidate={false}>
        {fields.map((f) => (
          <div key={f.name}>
            <label htmlFor={`${id}-${f.name}`} className="mb-2 block text-sm font-semibold">
              {f.label}
            </label>
            {f.type === 'select' ? (
              <select id={`${id}-${f.name}`} name={f.name} required className="field" defaultValue="">
                <option value="" disabled>
                  {t.forms.fields.choose}
                </option>
                {f.options.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            ) : (
              <input
                id={`${id}-${f.name}`}
                name={f.name}
                type={f.type}
                required
                placeholder={f.hint}
                list={f.list}
                autoComplete={f.autoComplete}
                inputMode={f.type === 'tel' ? 'tel' : f.type === 'number' ? 'numeric' : undefined}
                min={f.type === 'number' ? 0 : undefined}
                max={f.type === 'number' ? 60 : undefined}
                aria-invalid={f.name === 'phone' && phoneError ? true : undefined}
                aria-describedby={f.name === 'phone' && phoneError ? `${id}-phone-error` : undefined}
                className="field"
              />
            )}
            {f.name === 'phone' && phoneError && (
              <p id={`${id}-phone-error`} className="mt-2 text-sm text-[#ff9aa5]">
                {t.forms.invalidPhone}
              </p>
            )}
          </div>
        ))}

        <button type="submit" className="btn btn-primary mt-2 w-full sm:w-auto sm:justify-self-start" disabled={status === 'sending'}>
          {status === 'sending' ? t.forms.sending : submit}
        </button>
        <p aria-live="polite" className={`text-sm ${status === 'error' ? 'text-[#ff9aa5]' : 'text-accent'}`}>
          {status === 'done' ? t.forms.success : status === 'error' ? t.forms.error : ''}
        </p>
      </form>
    </div>
  );
}

export function Forms() {
  const { t } = useI18n();
  const f = t.forms.fields;
  return (
    <section aria-label={`${t.forms.waitlist.title} / ${t.forms.driver.title}`} className="mx-auto max-w-site px-5 py-24 sm:px-8 md:py-32">
      <datalist id="kochi-areas">
        {AREAS.map((a) => (
          <option key={a} value={a} />
        ))}
      </datalist>
      <div className="grid gap-6 lg:grid-cols-2">
        <LeadForm
          id="waitlist"
          kind="waitlist"
          title={t.forms.waitlist.title}
          sub={t.forms.waitlist.sub}
          submit={t.forms.waitlist.submit}
          fields={[
            { name: 'name', label: f.name, type: 'text', autoComplete: 'name' },
            { name: 'phone', label: f.phone, type: 'tel', hint: f.phoneHint, autoComplete: 'tel' },
            { name: 'area', label: f.area, type: 'text', hint: f.areaHint, list: 'kochi-areas' },
            { name: 'trip', label: f.trip, type: 'select', options: f.tripOptions },
          ]}
        />
        <LeadForm
          id="drive"
          kind="driver application"
          title={t.forms.driver.title}
          sub={t.forms.driver.sub}
          submit={t.forms.driver.submit}
          fields={[
            { name: 'name', label: f.name, type: 'text', autoComplete: 'name' },
            { name: 'phone', label: f.phone, type: 'tel', hint: f.phoneHint, autoComplete: 'tel' },
            { name: 'area', label: f.area, type: 'text', hint: f.areaHint, list: 'kochi-areas' },
            { name: 'experience', label: f.experience, type: 'number' },
            { name: 'transmission', label: f.transmission, type: 'select', options: f.transmissionOptions },
          ]}
        />
      </div>
    </section>
  );
}
