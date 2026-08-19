import { useEffect, useRef, useState } from 'react';
import { PublicShell } from '@/components/PublicShell';
import {
  loadPublicPagesConfig,
  createPublicRecord,
  prepareChallenge,
  PageUnavailableError,
  type PublicPagesConfig,
  type PublicPageConfig,
} from '@/lib/publicClient';
import { tx } from '@/i18n';
import { format } from 'date-fns';
import { IconPaw, IconCircleCheck, IconAlertCircle } from '@tabler/icons-react';

const SLUG = 'buchungsanfrage';

interface FormState {
  interessent_vorname: string;
  interessent_nachname: string;
  interessent_email: string;
  interessent_telefon: string;
  hund_name: string;
  hund_rasse: string;
  wunsch_anreise: string;
  wunsch_abreise: string;
  nachricht: string;
}

const EMPTY_FORM: FormState = {
  interessent_vorname: '',
  interessent_nachname: '',
  interessent_email: '',
  interessent_telefon: '',
  hund_name: '',
  hund_rasse: '',
  wunsch_anreise: '',
  wunsch_abreise: '',
  nachricht: '',
};

export default function Buchungsanfrage() {
  const [cfg, setCfg] = useState<PublicPagesConfig | null>(null);
  const [page, setPage] = useState<PublicPageConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState(false);

  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const firstInteractionRef = useRef(false);

  useEffect(() => {
    loadPublicPagesConfig(SLUG).then(c => {
      setCfg(c);
      setPage(c?.pages[SLUG] ?? null);
      setLoading(false);
      if (!c?.pages[SLUG]) setUnavailable(true);
    }).catch(err => {
      if (err instanceof PageUnavailableError) setUnavailable(true);
      setLoading(false);
    });
  }, []);

  const handleFirstInteraction = () => {
    if (firstInteractionRef.current || !cfg || !page) return;
    firstInteractionRef.current = true;
    const ep = page.endpoints?.find(e => e.op === 'create');
    if (ep?.app_id) {
      prepareChallenge(cfg, page, 'POST', `/apps/${ep.app_id}/records`);
    }
  };

  const set = (key: keyof FormState) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    handleFirstInteraction();
    setForm(f => ({ ...f, [key]: e.target.value }));
    if (errors[key]) setErrors(prev => ({ ...prev, [key]: undefined }));
  };

  const validate = (): boolean => {
    const next: Partial<Record<keyof FormState, string>> = {};
    if (!form.interessent_vorname.trim()) next.interessent_vorname = tx('Pflichtfeld');
    if (!form.interessent_nachname.trim()) next.interessent_nachname = tx('Pflichtfeld');
    if (!form.interessent_email.trim()) {
      next.interessent_email = tx('Pflichtfeld');
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.interessent_email)) {
      next.interessent_email = tx('Bitte eine gültige E-Mail-Adresse eingeben');
    }
    if (!form.hund_name.trim()) next.hund_name = tx('Pflichtfeld');
    if (!form.wunsch_anreise) next.wunsch_anreise = tx('Pflichtfeld');
    if (!form.wunsch_abreise) {
      next.wunsch_abreise = tx('Pflichtfeld');
    } else if (form.wunsch_anreise && form.wunsch_abreise <= form.wunsch_anreise) {
      next.wunsch_abreise = tx('Das Abreisedatum muss nach dem Anreisedatum liegen');
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cfg || !page) return;
    if (!validate()) return;

    setSubmitting(true);
    setSubmitError(null);
    try {
      const payload: Record<string, string> = {
        interessent_vorname: form.interessent_vorname.trim(),
        interessent_nachname: form.interessent_nachname.trim(),
        interessent_email: form.interessent_email.trim(),
        hund_name: form.hund_name.trim(),
        wunsch_anreise: format(new Date(form.wunsch_anreise), 'yyyy-MM-dd'),
        wunsch_abreise: format(new Date(form.wunsch_abreise), 'yyyy-MM-dd'),
      };
      if (form.interessent_telefon.trim()) payload.interessent_telefon = form.interessent_telefon.trim();
      if (form.hund_rasse.trim()) payload.hund_rasse = form.hund_rasse.trim();
      if (form.nachricht.trim()) payload.nachricht = form.nachricht.trim();

      await createPublicRecord(cfg, page, payload);
      setSubmitted(true);
      setForm(EMPTY_FORM);
    } catch {
      setSubmitError(tx('Etwas ist schiefgelaufen. Bitte versuche es erneut.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || unavailable) {
    return <PublicShell loading={loading} unavailable={unavailable} />;
  }

  if (!page) {
    return <PublicShell unavailable />;
  }

  const today = format(new Date(), 'yyyy-MM-dd');

  return (
    <PublicShell
      title={tx('Buchungsanfrage')}
      description={tx('Unverbindliche Anfrage für einen Aufenthalt in unserer Pension')}
    >
      <div className="space-y-6">
        {/* Intro */}
        <div className="flex items-start gap-3 rounded-xl bg-primary/5 border border-primary/20 p-4">
          <IconPaw size={24} className="shrink-0 text-primary mt-0.5" stroke={1.5} />
          <p className="text-sm text-muted-foreground leading-relaxed">
            {tx('Fülle das Formular aus und wir melden uns schnellstmöglich bei dir, um den Aufenthalt zu bestätigen. Die Anfrage ist völlig unverbindlich.')}
          </p>
        </div>

        {submitted ? (
          <div className="flex flex-col items-center gap-4 py-8 text-center">
            <IconCircleCheck size={48} className="text-emerald-500" stroke={1.5} />
            <div>
              <p className="text-lg font-semibold">{tx('Vielen Dank!')}</p>
              <p className="text-muted-foreground mt-1">{tx('Wir melden uns in Kürze.')}</p>
            </div>
            <button
              type="button"
              onClick={() => setSubmitted(false)}
              className="mt-2 text-sm text-primary underline underline-offset-4"
            >
              {tx('Weitere Anfrage stellen')}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6" noValidate>
            {/* Interessent */}
            <fieldset className="space-y-4">
              <legend className="text-sm font-semibold text-foreground">
                {tx('Ihre Kontaktdaten')}
              </legend>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field
                  label={tx('Vorname')}
                  required
                  error={errors.interessent_vorname}
                >
                  <input
                    type="text"
                    value={form.interessent_vorname}
                    onChange={set('interessent_vorname')}
                    className={inputClass(!!errors.interessent_vorname)}
                    placeholder={tx('z.B. Maria')}
                    autoComplete="given-name"
                  />
                </Field>
                <Field
                  label={tx('Nachname')}
                  required
                  error={errors.interessent_nachname}
                >
                  <input
                    type="text"
                    value={form.interessent_nachname}
                    onChange={set('interessent_nachname')}
                    className={inputClass(!!errors.interessent_nachname)}
                    placeholder={tx('z.B. Müller')}
                    autoComplete="family-name"
                  />
                </Field>
              </div>
              <Field
                label={tx('E-Mail-Adresse')}
                required
                error={errors.interessent_email}
              >
                <input
                  type="email"
                  value={form.interessent_email}
                  onChange={set('interessent_email')}
                  className={inputClass(!!errors.interessent_email)}
                  placeholder={tx('z.B. maria@beispiel.de')}
                  autoComplete="email"
                  inputMode="email"
                />
              </Field>
              <Field
                label={tx('Telefonnummer')}
                error={errors.interessent_telefon}
                hint={tx('Optional')}
              >
                <input
                  type="tel"
                  value={form.interessent_telefon}
                  onChange={set('interessent_telefon')}
                  className={inputClass(false)}
                  placeholder={tx('z.B. 0151 12345678')}
                  autoComplete="tel"
                  inputMode="tel"
                />
              </Field>
            </fieldset>

            <hr className="border-border" />

            {/* Hund */}
            <fieldset className="space-y-4">
              <legend className="text-sm font-semibold text-foreground">
                {tx('Ihr Hund')}
              </legend>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field
                  label={tx('Name des Hundes')}
                  required
                  error={errors.hund_name}
                >
                  <input
                    type="text"
                    value={form.hund_name}
                    onChange={set('hund_name')}
                    className={inputClass(!!errors.hund_name)}
                    placeholder={tx('z.B. Bello')}
                  />
                </Field>
                <Field
                  label={tx('Rasse')}
                  error={errors.hund_rasse}
                  hint={tx('Optional')}
                >
                  <input
                    type="text"
                    value={form.hund_rasse}
                    onChange={set('hund_rasse')}
                    className={inputClass(false)}
                    placeholder={tx('z.B. Labrador')}
                  />
                </Field>
              </div>
            </fieldset>

            <hr className="border-border" />

            {/* Wunschzeitraum */}
            <fieldset className="space-y-4">
              <legend className="text-sm font-semibold text-foreground">
                {tx('Gewünschter Aufenthaltszeitraum')}
              </legend>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field
                  label={tx('Anreisedatum')}
                  required
                  error={errors.wunsch_anreise}
                >
                  <input
                    type="date"
                    value={form.wunsch_anreise}
                    onChange={set('wunsch_anreise')}
                    min={today}
                    className={inputClass(!!errors.wunsch_anreise)}
                  />
                </Field>
                <Field
                  label={tx('Abreisedatum')}
                  required
                  error={errors.wunsch_abreise}
                >
                  <input
                    type="date"
                    value={form.wunsch_abreise}
                    onChange={set('wunsch_abreise')}
                    min={form.wunsch_anreise || today}
                    className={inputClass(!!errors.wunsch_abreise)}
                  />
                </Field>
              </div>
            </fieldset>

            <hr className="border-border" />

            {/* Nachricht */}
            <Field
              label={tx('Nachricht & Anmerkungen')}
              hint={tx('Optional')}
            >
              <textarea
                value={form.nachricht}
                onChange={set('nachricht')}
                rows={4}
                className={`${inputClass(false)} resize-none`}
                placeholder={tx('Besonderheiten, Fragen oder spezielle Wünsche …')}
              />
            </Field>

            {submitError && (
              <div className="flex items-start gap-2 rounded-lg bg-destructive/10 border border-destructive/20 p-3 text-sm text-destructive">
                <IconAlertCircle size={16} className="shrink-0 mt-0.5" />
                <span>{submitError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {submitting ? tx('Wird gesendet …') : tx('Anfrage absenden')}
            </button>
          </form>
        )}
      </div>
    </PublicShell>
  );
}

function inputClass(hasError: boolean) {
  return [
    'w-full rounded-lg border bg-background px-3 py-2 text-sm transition-colors',
    'focus:outline-none focus:ring-2 focus:ring-primary/50',
    hasError
      ? 'border-destructive focus:ring-destructive/40'
      : 'border-input focus:border-primary',
  ].join(' ');
}

function Field({
  label,
  required,
  hint,
  error,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-1.5">
        <label className="text-sm font-medium text-foreground">
          {label}
          {required && <span className="ml-0.5 text-destructive">*</span>}
        </label>
        {hint && !required && (
          <span className="text-xs text-muted-foreground">({hint})</span>
        )}
      </div>
      {children}
      {error && (
        <p className="text-xs text-destructive">{error}</p>
      )}
    </div>
  );
}
