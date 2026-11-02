import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { PortfolioCard } from '@/components/portfolio-card';
import { PortfolioFilter } from '@/components/portfolio-filter';
import { getVisiblePortfolio } from '@/lib/queries';
import { pageMetadata } from '@/lib/seo';
import type { Locale } from '@/lib/validation';

// Страница читает базу, поэтому рендерится по запросу, а не на сборке.
// Причина в схеме деплоя: бандл собирается на машине разработчика, и любой
// пререндер зашил бы в HTML содержимое дев-базы, а не боевой. Побочный
// плюс — сборке вообще не нужен доступ к БД, она проходит где угодно.
export const dynamic = 'force-dynamic';


export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'meta.portfolio' });
  return pageMetadata({ locale, path: '/portfolio', title: t('title'), description: t('description') });
}


const CATEGORY_ORDER = ['PC', 'NETWORK', 'WEB'] as const;

export default async function PortfolioPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ category?: string | string[] }>;
}) {
  const { locale } = await params;
  const { category } = await searchParams;
  setRequestLocale(locale);
  const l = locale as Locale;

  const t = await getTranslations('portfolio');
  const all = await getVisiblePortfolio();

  // Пилюли только для категорий, где есть работы: пилюля, ведущая на пустую
  // сетку, хуже её отсутствия. Неизвестный ?category= просто показывает всё.
  const categories = CATEGORY_ORDER.filter((c) => all.some((item) => item.category === c));
  const active = categories.find((c) => c === category) ?? null;
  const items = active ? all.filter((item) => item.category === active) : all;

  return (
    <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
      <h1 className="heading-page">{t('h1')}</h1>
      <p className="mt-4 max-w-2xl text-base text-muted-foreground sm:text-lg">{t('lead')}</p>

      {categories.length > 1 && <PortfolioFilter categories={categories} active={active} className="mt-8" />}

      {items.length ? (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <PortfolioCard key={item.id} item={item} locale={l} />
          ))}
        </div>
      ) : (
        <p className="mt-12 rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
          {t('empty')}
        </p>
      )}
    </section>
  );
}
