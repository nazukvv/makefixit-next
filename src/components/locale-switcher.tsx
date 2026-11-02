'use client';

import { useLocale } from 'next-intl';
import { usePathname, useRouter } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { useTransition } from 'react';
import { cn } from '@/lib/utils';

const LABELS: Record<string, string> = { ru: 'RU', cs: 'CZ', en: 'EN' };

export function LocaleSwitcher({ className }: { className?: string }) {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();

  return (
    <div
      className={cn(
        'inline-flex items-center gap-0.5 rounded-lg border border-border bg-muted/40 p-0.5',
        pending && 'opacity-60',
        className,
      )}
      role="group"
      aria-label="Language"
    >
      {routing.locales.map((code) => {
        const active = code === locale;
        return (
          <button
            key={code}
            type="button"
            aria-current={active ? 'true' : undefined}
            disabled={active || pending}
            onClick={() =>
              // pathname из next-intl уже без префикса локали,
              // поэтому текущая страница сохраняется при переключении
              startTransition(() => {
                router.replace(pathname, { locale: code });
              })
            }
            className={cn(
              'rounded-md px-2 py-1 text-xs font-semibold tracking-wide transition-colors duration-200',
              active
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:bg-accent hover:text-foreground',
            )}
          >
            {LABELS[code]}
          </button>
        );
      })}
    </div>
  );
}
