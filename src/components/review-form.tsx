'use client';

import { useActionState, useId, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { submitReview } from '@/app/actions';
import { initialFormState } from '@/lib/form-state';
import { HONEYPOT_FIELD } from '@/lib/constants';
import { Turnstile } from './turnstile';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';
import { CheckCircle2, Loader2, Star } from 'lucide-react';

type ServiceOption = { id: string; title: string };

export function ReviewForm({ services }: { services: ServiceOption[] }) {
  const t = useTranslations('reviews');
  const tl = useTranslations('lead');
  const te = useTranslations('errors');
  const locale = useLocale();
  const uid = useId();
  const [state, action, pending] = useActionState(submitReview, initialFormState);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [resetKey, setResetKey] = useState(0);

  if (state.status === 'ok') {
    return (
      <div className="rounded-xl border border-primary/30 bg-primary/5 p-6 text-center">
        <CheckCircle2 className="mx-auto size-9 text-primary" aria-hidden />
        <p className="mt-3 text-sm">{t('ok')}</p>
        <Button
          variant="outline"
          shape="pill"
          className="mt-4"
          onClick={() => {
            setRating(0);
            setResetKey((k) => k + 1);
          }}
        >
          {tl('again')}
        </Button>
      </div>
    );
  }

  const shown = hover || rating;

  return (
    <form key={resetKey} action={action} className="space-y-5">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="rating" value={rating} />

      <div className="absolute left-[-9999px] h-px w-px overflow-hidden" aria-hidden>
        <label htmlFor={`${uid}-hp`}>Company website</label>
        <input id={`${uid}-hp`} type="text" name={HONEYPOT_FIELD} tabIndex={-1} autoComplete="off" />
      </div>

      <div>
        <Label htmlFor={`${uid}-name`}>{t('name')}</Label>
        <Input id={`${uid}-name`} name="name" placeholder={t('namePh')} required className="mt-1.5" />
        {state.errors?.name && <p className="mt-1.5 text-sm text-destructive">{te('required')}</p>}
      </div>

      <fieldset>
        <legend className="text-sm font-medium">{t('rating')}</legend>
        <div className="mt-1.5 flex gap-1" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((v) => (
            <button
              key={v}
              type="button"
              aria-label={`${v} / 5`}
              aria-pressed={rating === v}
              onClick={() => setRating(v)}
              onMouseEnter={() => setHover(v)}
              className="rounded p-1 transition-transform hover:-translate-y-0.5 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <Star
                className={cn('size-7', v <= shown ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/40')}
                aria-hidden
              />
            </button>
          ))}
        </div>
        {state.errors?.rating && <p className="mt-1.5 text-sm text-destructive">{te('required')}</p>}
      </fieldset>

      <div>
        <Label htmlFor={`${uid}-service`}>{t('service')}</Label>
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
        <Label htmlFor={`${uid}-text`}>{t('text')}</Label>
        <Textarea id={`${uid}-text`} name="text" rows={5} placeholder={t('textPh')} required className="mt-1.5" />
        {state.errors?.text && <p className="mt-1.5 text-sm text-destructive">{te('required')}</p>}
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
      </div>

      <div className="flex items-start gap-3">
        <Checkbox id={`${uid}-consent`} name="consent" className="mt-0.5" />
        <Label htmlFor={`${uid}-consent`} className="text-sm font-normal leading-snug">
          {tl('consent')} ·{' '}
          <Link href="/privacy" className="underline underline-offset-2 hover:text-primary">
            {tl('consentLink')}
          </Link>
        </Label>
      </div>
      {state.errors?.consent && <p className="text-sm text-destructive">{te('consent_required')}</p>}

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
