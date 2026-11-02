import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ReviewCard, Stars } from '@/components/review-card';
import { ReviewForm } from '@/components/review-form';
import { getApprovedReviews, getReviewStats, getServiceOptions } from '@/lib/queries';
import { pageMetadata } from '@/lib/seo';
import { SITE } from '@/lib/site';
import type { Locale } from '@/lib/validation';

// Страница читает базу, поэтому рендерится по запросу, а не на сборке.
// Причина в схеме деплоя: бандл собирается на машине разработчика, и любой
// пререндер зашил бы в HTML содержимое дев-базы, а не боевой. Побочный
// плюс — сборке вообще не нужен доступ к БД, она проходит где угодно.
export const dynamic = 'force-dynamic';


export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'meta.reviews' });
  return pageMetadata({ locale, path: '/reviews', title: t('title'), description: t('description') });
}


export default async function ReviewsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const l = locale as Locale;

  const t = await getTranslations('reviews');
  const tcommon = await getTranslations('common');
  const [reviews, stats, options] = await Promise.all([
    getApprovedReviews(),
    getReviewStats(),
    getServiceOptions(l),
  ]);

  // Разметка Review для rich snippets — только реальные одобренные отзывы.
  // Выдумывать рейтинг нельзя: Google за это снимает расширенный сниппет.
  const jsonLd =
    reviews.length > 0
      ? {
          '@context': 'https://schema.org',
          '@type': 'LocalBusiness',
          name: SITE.name,
          url: `${SITE.url}/${locale}`,
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: stats.average,
            reviewCount: stats.count,
            bestRating: 5,
            worstRating: 1,
          },
          review: reviews.slice(0, 20).map((r) => ({
            '@type': 'Review',
            author: { '@type': 'Person', name: r.name },
            datePublished: r.createdAt.toISOString().slice(0, 10),
            reviewBody: r.text,
            reviewRating: { '@type': 'Rating', ratingValue: r.rating, bestRating: 5, worstRating: 1 },
          })),
        }
      : null;

  return (
    <>
      {jsonLd && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      )}

      <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-20">
        <h1 className="heading-page">{t('h1')}</h1>
        <p className="mt-4 max-w-2xl text-base text-muted-foreground sm:text-lg">{t('lead')}</p>

        {stats.count > 0 && (
          <div className="mt-8 flex flex-wrap items-center gap-3 rounded-xl border border-border bg-muted/30 px-4 py-3">
            <Stars value={Math.round(stats.average)} />
            <span className="text-lg font-semibold">{stats.average}</span>
            <span className="text-sm text-muted-foreground">
              {t('ratingOf')} · {t('count', { count: stats.count })}
            </span>
          </div>
        )}

        <div className="mt-12 grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:items-start">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            {reviews.length ? (
              reviews.map((r) => (
                <ReviewCard key={r.id} review={r} locale={locale} photoAlt={tcommon('photoAlt')} />
              ))
            ) : (
              <p className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground sm:col-span-2">
                {t('empty')}
              </p>
            )}
          </div>

          <aside className="rounded-2xl border border-border bg-card p-5 sm:p-6 lg:sticky lg:top-20">
            <h2 className="heading-block">{t('formTitle')}</h2>
            <p className="mt-1.5 text-sm text-muted-foreground">{t('formLead')}</p>
            <div className="mt-5">
              <ReviewForm services={options} />
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
