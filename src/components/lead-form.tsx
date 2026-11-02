'use client';

import { useActionState, useId, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { submitLead } from '@/app/actions';
import { initialFormState } from '@/lib/form-state';
import { HONEYPOT_FIELD } from '@/lib/constants';
import { Turnstile } from './turnstile';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { CheckCircle2, Loader2 } from 'lucide-react';

type ServiceOption = { id: string; title: string };

export function LeadForm({ services }: { services: ServiceOption[] }) {
  const t = useTranslations('lead');
  const te = useTranslations('errors');
  const locale = useLocale();
  const uid = useId();
  const [state, action, pending] = useActionState(submitLead, initialFormState);
  const [resetKey, setResetKey] = useState(0);

  const err = (field: string) => {
    const code = state.errors?.[field];
    if (!code) return null;
    // Ключи из Zod приходят кодами — переводим их словарём
    const known = ['consent_required', 'required', 'tooShort', 'tooLong'];
    return (
      <p className="mt-1.5 text-sm text-destructive">
        {known.includes(code) ? te(code as 'required') : te('required')}
      </p>
    );
  };

  if (state.status === 'ok') {
    return (
      <div className="rounded-xl border border-primary/30 bg-primary/5 p-6 text-center sm:p-8">
        <CheckCircle2 className="mx-auto size-10 text-primary" aria-hidden />
        <h3 className="mt-4 text-lg font-semibold">{t('okTitle')}</h3>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">{t('okText')}</p>
        <Button variant="outline" shape="pill" className="mt-5" onClick={() => setResetKey((k) => k + 1)}>
          {t('again')}
        </Button>
      </div>
    );
  }

  return (
    <form key={resetKey} action={action} className="space-y-5">
      <input type="hidden" name="locale" value={locale} />

      {/* Ловушка для ботов: вне потока и скрыта от программ чтения с экрана */}
      <div className="absolute left-[-9999px] h-px w-px overflow-hidden" aria-hidden>
        <label htmlFor={`${uid}-hp`}>Company website</label>
        <input id={`${uid}-hp`} type="text" name={HONEYPOT_FIELD} tabIndex={-1} autoComplete="off" />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <Label htmlFor={`${uid}-name`}>{t('name')}</Label>
          <Input id={`${uid}-name`} name="name" placeholder={t('namePh')} autoComplete="name" required className="mt-1.5" />
          {err('name')}
        </div>

        <div>
          <Label htmlFor={`${uid}-contact`}>{t('contact')}</Label>
          <Input id={`${uid}-contact`} name="contact" placeholder={t('contactPh')} required className="mt-1.5" />
          <p className="mt-1.5 text-xs text-muted-foreground">{t('contactHint')}</p>
          {err('contact')}
        </div>
      </div>

      <div>
        <Label htmlFor={`${uid}-service`}>{t('service')}</Label>
        {/* Нативный select: он лучше работает на мобильных и не требует JS */}
        <select
          id={`${uid}-service`}
          name="serviceId"
          defaultValue=""
          className="mt-1.5 h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 md:text-sm"
        >
          <option value="">{t('serviceAny')}</option>
          {services.map((s) => (
            <option key={s.id} value={s.id}>
              {s.title}
            </option>
          ))}
        </select>
      </div>

      <div>
        <Label htmlFor={`${uid}-message`}>{t('message')}</Label>
        <Textarea id={`${uid}-message`} name="message" rows={5} placeholder={t('messagePh')} required className="mt-1.5" />
        {err('message')}
      </div>

      <div>
        <Label htmlFor={`${uid}-photos`}>{t('photos')}</Label>
        <Input
          id={`${uid}-photos`}
          name="photos"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/heic"
          multiple
          className="mt-1.5 file:mr-3 file:text-sm"
        />
        <p className="mt-1.5 text-xs text-muted-foreground">{t('photosHint')}</p>
      </div>

      <div className="flex items-start gap-3">
        <Checkbox id={`${uid}-consent`} name="consent" className="mt-0.5" />
        <Label htmlFor={`${uid}-consent`} className="text-sm font-normal leading-snug">
          {t('consent')} ·{' '}
          <Link href="/privacy" className="underline underline-offset-2 hover:text-primary">
            {t('consentLink')}
          </Link>
        </Label>
      </div>
      {err('consent')}

      <Turnstile />

      {state.status === 'error' && state.message && (
        <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {te(state.message as 'generic')}
        </p>
      )}

      <Button type="submit" size="lg" shape="pill" className="w-full sm:w-auto" disabled={pending}>
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
        {pending ? t('sending') : t('submit')}
      </Button>
    </form>
  );
}
