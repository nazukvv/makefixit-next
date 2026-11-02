'use client';

import { useSyncExternalStore } from 'react';
import { useTheme } from 'next-themes';
import { useTranslations } from 'next-intl';
import { Moon, Sun } from 'lucide-react';
import { cn } from '@/lib/utils';

const OPTIONS = [
  { value: 'light', icon: Sun, key: 'light' },
  { value: 'dark', icon: Moon, key: 'dark' },
] as const;

/** Размеры совпадают с LocaleSwitcher — элементы в шапке должны быть одной высоты. */
const SHELL = 'inline-flex items-center gap-0.5 rounded-lg border border-border bg-muted/40 p-0.5';
const ITEM = 'grid size-7 place-items-center rounded-md transition-colors duration-200';

export function ThemeToggle({ className }: { className?: string }) {
  const t = useTranslations('nav.theme');
  // resolvedTheme, а не theme: пока посетитель ничего не выбрал, тема берётся
  // из настроек системы и в theme лежит 'system' — кнопки с таким значением
  // больше нет, и без этого ни одна из двух не была бы подсвечена.
  const { resolvedTheme, setTheme } = useTheme();

  // До гидратации реальная тема неизвестна: на сервере нет ни localStorage,
  // ни медиазапроса. Рендерим заглушку той же геометрии, чтобы шапка
  // не дёргалась, когда появится настоящий переключатель.
  //
  // useSyncExternalStore вместо useState + useEffect: он штатно различает
  // серверный и клиентский снимок, и линтер не ругается на setState в эффекте.
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  if (!mounted) {
    return (
      <div className={cn(SHELL, className)} aria-hidden>
        {OPTIONS.map((o) => (
          <span key={o.value} className={ITEM} />
        ))}
      </div>
    );
  }

  return (
    <div className={cn(SHELL, className)} role="group" aria-label={t('label')}>
      {OPTIONS.map(({ value, icon: Icon, key }) => {
        const active = resolvedTheme === value;
        return (
          <button
            key={value}
            type="button"
            aria-label={t(key)}
            title={t(key)}
            aria-pressed={active}
            onClick={() => setTheme(value)}
            className={cn(
              ITEM,
              active
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:bg-accent hover:text-foreground',
            )}
          >
            <Icon className="size-3.5" aria-hidden />
          </button>
        );
      })}
    </div>
  );
}
