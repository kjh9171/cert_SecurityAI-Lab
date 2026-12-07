'use client';

import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from 'react';
import Link from '@/lib/router-link';
import {
  CONTACT_LIMITS,
  EMPTY_CONTACT_INPUT,
  normalizeContactInput,
  validateContact,
  type ContactErrors,
  type ContactField,
  type ContactInput,
} from '@/lib/contact-schema';
import { contactCopy } from '@/data/siteContent';
import { OPEN_CONTACT_EVENT } from '@/lib/contact-events';

type Status = 'idle' | 'submitting' | 'success';

const FIELDS: ContactField[] = ['company', 'name', 'email', 'message', 'consent'];

function fieldError(errors: ContactErrors, field: ContactField): string | undefined {
  return errors[field];
}

export default function ContactDrawer() {
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<ContactInput>(EMPTY_CONTACT_INPUT);
  const [errors, setErrors] = useState<ContactErrors>({});
  const [status, setStatus] = useState<Status>('idle');
  const [serverError, setServerError] = useState('');
  const panelRef = useRef<HTMLDivElement>(null);
  const firstFieldRef = useRef<HTMLInputElement>(null);
  const titleId = useId();

  const close = useCallback(() => {
    setOpen(false);
  }, []);

  useEffect(() => {
    const handler = () => {
      setOpen(true);
      setServerError('');
      setErrors({});
      setStatus((previous) => (previous === 'success' ? 'idle' : previous));
    };
    window.addEventListener(OPEN_CONTACT_EVENT, handler);
    return () => window.removeEventListener(OPEN_CONTACT_EVENT, handler);
  }, []);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.body.style.overflow = 'hidden';
    const timer = window.setTimeout(() => firstFieldRef.current?.focus(), 120);

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        close();
        return;
      }
      if (event.key !== 'Tab' || !panelRef.current) return;

      const focusable = panelRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]):not([tabindex="-1"]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', onKey);

    return () => {
      document.body.style.overflow = previous;
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
      trigger?.focus();
    };
  }, [open, close]);

  useEffect(() => {
    if (status === 'success') {
      setValues(EMPTY_CONTACT_INPUT);
      setErrors({});
      setServerError('');
    }
  }, [status]);

  function update<K extends keyof ContactInput>(key: K, value: ContactInput[K]) {
    setValues((previous) => ({ ...previous, [key]: value }));
    if (key !== 'website') {
      setErrors((previous) => ({ ...previous, [key]: undefined }));
    }
    setServerError('');
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (status === 'submitting') return;

    const normalized = normalizeContactInput(values);
    const nextErrors = validateContact(normalized);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      const firstInvalid = FIELDS.find((field) => nextErrors[field]);
      if (firstInvalid) {
        document.getElementById(`contact-${firstInvalid}`)?.focus();
      }
      return;
    }

    setStatus('submitting');
    setServerError('');

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(normalized),
      });

      if (!response.ok) {
        const data: unknown = await response.json().catch(() => null);
        if (data && typeof data === 'object') {
          const record = data as { message?: unknown; errors?: unknown };
          if (record.errors && typeof record.errors === 'object') {
            setErrors(record.errors as ContactErrors);
          }
          if (typeof record.message === 'string') setServerError(record.message);
        } else {
          setServerError(contactCopy.errorFallback);
        }
        setStatus('idle');
        return;
      }

      setStatus('success');
    } catch {
      setServerError(contactCopy.errorFallback);
      setStatus('idle');
    }
  };


  return (
    <div className="lp-drawer" data-open={open} aria-hidden={!open}>
      <div className="lp-drawer-backdrop" aria-hidden onClick={close} />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="lp-drawer-panel"
      >
        <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-5 md:px-8">
          <span className="lp-mono text-white/55">{contactCopy.eyebrow}</span>
          <button
            type="button"
            onClick={close}
            aria-label={contactCopy.close}
            className="lp-mono text-white/50 transition-colors duration-300 hover:text-white"
          >
            {contactCopy.close} ×
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-10 md:px-8">
          {status === 'success' ? (
            <div role="status" className="flex flex-col items-start gap-4">
              <span aria-hidden className="text-2xl text-white/60">✓</span>
              <h2 className="lp-keep text-[clamp(1.5rem,4vw,2rem)] font-medium tracking-[-0.02em] text-[var(--lp-fg)]">
                {contactCopy.successTitle}
              </h2>
              <p className="lp-keep text-[0.9375rem] leading-relaxed text-[var(--lp-muted)]">
                {contactCopy.successBody}
              </p>
              <button type="button" onClick={close} className="lp-btn mt-6">
                {contactCopy.close}
              </button>
            </div>
          ) : (
            <>
              <h2
                id={titleId}
                className="lp-keep text-[clamp(1.75rem,4.5vw,2.25rem)] font-medium leading-[1.2] tracking-[-0.025em] text-[var(--lp-fg)]"
              >
                {contactCopy.title}
              </h2>
              <p className="lp-keep mt-3 text-[0.9375rem] leading-relaxed text-[var(--lp-muted)]">
                {contactCopy.description}
              </p>

              <form onSubmit={handleSubmit} noValidate className="mt-10 space-y-7">
                {/* Honeypot: hidden from people, visible to naive bots. */}
                <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden" tabIndex={-1}>
                  <label htmlFor="contact-website">Website</label>
                  <input
                    id="contact-website"
                    name="website"
                    type="text"
                    autoComplete="off"
                    tabIndex={-1}
                    value={values.website}
                    onChange={(event) => update('website', event.target.value)}
                  />
                </div>

                <div>
                  <label htmlFor="contact-company" className="lp-label mb-1 block text-white/55">
                    {contactCopy.fields.company.label}
                  </label>
                  <input
                    ref={firstFieldRef}
                    id="contact-company"
                    name="company"
                    type="text"
                    autoComplete="organization"
                    maxLength={CONTACT_LIMITS.company}
                    placeholder={contactCopy.fields.company.placeholder}
                    value={values.company}
                    onChange={(event) => update('company', event.target.value)}
                    aria-invalid={Boolean(fieldError(errors, 'company'))}
                    aria-describedby={fieldError(errors, 'company') ? 'contact-company-error' : undefined}
                    className="lp-field"
                  />
                  {fieldError(errors, 'company') && (
                    <p id="contact-company-error" className="mt-1.5 text-[11.5px] text-[var(--lp-danger)]">
                      {fieldError(errors, 'company')}
                    </p>
                  )}
                </div>

                <div className="grid gap-7 sm:grid-cols-2">
                  <div>
                    <label htmlFor="contact-name" className="lp-label mb-1 block text-white/55">
                      {contactCopy.fields.name.label}
                    </label>
                    <input
                      id="contact-name"
                      name="name"
                      type="text"
                      autoComplete="name"
                      maxLength={CONTACT_LIMITS.name}
                      placeholder={contactCopy.fields.name.placeholder}
                      value={values.name}
                      onChange={(event) => update('name', event.target.value)}
                      aria-invalid={Boolean(fieldError(errors, 'name'))}
                      aria-describedby={fieldError(errors, 'name') ? 'contact-name-error' : undefined}
                      className="lp-field"
                    />
                    {fieldError(errors, 'name') && (
                      <p id="contact-name-error" className="mt-1.5 text-[11.5px] text-[var(--lp-danger)]">
                        {fieldError(errors, 'name')}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="contact-email" className="lp-label mb-1 block text-white/55">
                      {contactCopy.fields.email.label}
                    </label>
                    <input
                      id="contact-email"
                      name="email"
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      maxLength={CONTACT_LIMITS.email}
                      placeholder={contactCopy.fields.email.placeholder}
                      value={values.email}
                      onChange={(event) => update('email', event.target.value)}
                      aria-invalid={Boolean(fieldError(errors, 'email'))}
                      aria-describedby={fieldError(errors, 'email') ? 'contact-email-error' : undefined}
                      className="lp-field"
                    />
                    {fieldError(errors, 'email') && (
                      <p id="contact-email-error" className="mt-1.5 text-[11.5px] text-[var(--lp-danger)]">
                        {fieldError(errors, 'email')}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex items-baseline justify-between">
                    <label htmlFor="contact-message" className="lp-label text-white/55">
                      {contactCopy.fields.message.label}
                    </label>
                    <span className="lp-mono text-[9px] text-white/55">
                      {values.message.length}/{CONTACT_LIMITS.message}
                    </span>
                  </div>
                  <textarea
                    id="contact-message"
                    name="message"
                    rows={5}
                    maxLength={CONTACT_LIMITS.message}
                    placeholder={contactCopy.fields.message.placeholder}
                    value={values.message}
                    onChange={(event) => update('message', event.target.value)}
                    aria-invalid={Boolean(fieldError(errors, 'message'))}
                    aria-describedby={fieldError(errors, 'message') ? 'contact-message-error' : undefined}
                    className="lp-field resize-none"
                  />
                  {fieldError(errors, 'message') && (
                    <p id="contact-message-error" className="mt-1.5 text-[11.5px] text-[var(--lp-danger)]">
                      {fieldError(errors, 'message')}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="contact-consent" className="flex cursor-pointer items-start gap-3">
                    <input
                      id="contact-consent"
                      name="consent"
                      type="checkbox"
                      checked={values.consent}
                      onChange={(event) => update('consent', event.target.checked)}
                      aria-invalid={Boolean(fieldError(errors, 'consent'))}
                      aria-describedby={fieldError(errors, 'consent') ? 'contact-consent-error' : undefined}
                      className="mt-1 h-3.5 w-3.5 shrink-0 accent-[#ededef]"
                    />
                    <span className="lp-keep text-[12.5px] leading-relaxed text-white/50">
                      {contactCopy.consent}{' '}
                      <Link
                        href="/privacy"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="lp-underline text-white/75 hover:text-white"
                      >
                        {contactCopy.privacyLinkLabel}
                      </Link>
                    </span>
                  </label>
                  {fieldError(errors, 'consent') && (
                    <p id="contact-consent-error" className="mt-1.5 text-[11.5px] text-[var(--lp-danger)]">
                      {fieldError(errors, 'consent')}
                    </p>
                  )}
                </div>

                {serverError && (
                  <p role="alert" className="border-l border-[var(--lp-danger)] pl-3 text-[12px] leading-relaxed text-[var(--lp-danger)]">
                    {serverError}
                  </p>
                )}

                <div className="flex flex-col-reverse gap-5 pt-2 sm:flex-row sm:items-center sm:justify-between">
                  <p className="lp-keep max-w-[30ch] text-[10.5px] leading-relaxed text-white/45">
                    {contactCopy.finePrint}
                  </p>
                  <button
                    type="submit"
                    disabled={status === 'submitting'}
                    aria-busy={status === 'submitting'}
                    className="lp-btn lp-btn-solid group shrink-0"
                  >
                    {status === 'submitting' ? contactCopy.submitting : contactCopy.submit}
                    <span aria-hidden className={`text-[13px] leading-none ${status === 'submitting' ? 'animate-pulse' : 'lp-arrow'}`}>
                      →
                    </span>
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
