import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/utils';
import type { PortfolioItem } from '@/lib/queries';

type Category = PortfolioItem['category'];

/**
 * Пилюли-фильтры над сеткой работ.
 * Это обычные ссылки с ?category=: фильтр работает без JS, а отфильтрованную
 * страницу можно отправить клиенту. scroll={false} — при смене категории
 * страница остаётся на месте и не прыгает к началу.
 */
export async function PortfolioFilter({
  categories,
  active,
  className,
}: {
  categories: Category[];
  active: Category | null;
  className?: string;
}) {
  const t = await getTranslations('portfolio');
  const th = await getTranslations('home');
  const tc = await getTranslations('categories');

  const pills = [
    { key: 'all', label: th('portfolioAll'), href: '/portfolio', on: active === null },
    ...categories.map((cat) => ({
      key: cat,
      label: tc(cat),
      href: { pathname: '/portfolio', query: { category: cat } },
      on: active === cat,
    })),
  ];

  return (
    <nav aria-label={t('h1')} className={cn('flex flex-wrap gap-2', className)}>
      {pills.map(({ key, label, href, on }) => (
        <Link
          key={key}
          href={href}
          scroll={false}
          aria-current={on ? 'true' : undefined}
          className={cn(
            'inline-flex min-h-10 items-center rounded-full border px-4 text-sm font-medium transition-colors duration-200',
            'focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none',
            on
              ? 'border-primary bg-primary text-primary-foreground'
              : 'border-border text-muted-foreground hover:border-primary/50 hover:text-foreground',
          )}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
