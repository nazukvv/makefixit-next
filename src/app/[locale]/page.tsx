import type { Metadata } from 'next';
import Image from 'next/image';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { LinkButton } from '@/components/ui/link-button';
import { Card } from '@/components/ui/card';
import { LeadForm } from '@/components/lead-form';
import { ProcessSteps } from '@/components/process-steps';
import { ReviewCard, Stars } from '@/components/review-card';
import { PortfolioCard } from '@/components/portfolio-card';
import { IconBadge } from '@/components/icon-badge';
import {
  getApprovedReviews,
  getReviewStats,
  getServiceOptions,
  getVisibleServices,
  getVisiblePortfolio,
  serviceTitle,
} from '@/lib/queries';
import { getProcessSteps } from '@/lib/process';
import { pageMetadata } from '@/lib/seo';
import { SITE } from '@/lib/site';
import { CARD_HOVER, cn } from '@/lib/utils';
import type { Locale } from '@/lib/validation';
import { ArrowRight, BadgeCheck, Cpu, Globe, Search, Wallet, Wifi } from 'lucide-react';

// Страница читает базу, поэтому рендерится по запросу, а не на сборке.
// Причина в схеме деплоя: бандл собирается на машине разработчика, и любой
// пререндер зашил бы в HTML содержимое дев-базы, а не боевой. Побочный
// плюс — сборке вообще не нужен доступ к БД, она проходит где угодно.
export const dynamic = 'force-dynamic';


export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'meta.home' });
  return pageMetadata({ locale, title: t('title'), description: t('description') });
}

const CAT_ICONS = { PC: Cpu, NETWORK: Wifi, WEB: Globe } as const;

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const l = locale as Locale;

  const t = await getTranslations('home');
  const ts = await getTranslations('services');
  const tc = await getTranslations('categories');
  const tr = await getTranslations('reviews');
  const ta = await getTranslations('about');
  const tcommon = await getTranslations('common');

  const [services, options, reviews, stats, steps, works] = await Promise.all([
    getVisibleServices(),
    getServiceOptions(l),
    getApprovedReviews(3),
    getReviewStats(),
    getProcessSteps(l),
    getVisiblePortfolio(3),
  ]);

  const byCategory = (['PC', 'NETWORK', 'WEB'] as const)
    .map((cat) => ({
      cat,
      items: services.filter((s) => s.category === cat),
      cheapest: services.filter((s) => s.category === cat).sort((a, b) => a.price - b.price)[0],
    }))
    .filter((g) => g.items.length > 0);

  // Structured data: карточка бизнеса + агрегированный рейтинг для rich snippets.
  // AggregateRating добавляем только при наличии реальных отзывов —
  // выдумывать рейтинг нельзя, Google за это наказывает.
  const jsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: SITE.name,
    description: t('lead'),
    telephone: SITE.phone,
    email: SITE.email,
    url: `${SITE.url}/${locale}`,
    areaServed: { '@type': 'City', name: 'Praha' },
    address: { '@type': 'PostalAddress', addressLocality: 'Praha', addressCountry: 'CZ' },
    priceRange: '400–20000 Kč',
    sameAs: [SITE.telegramUrl, SITE.whatsappUrl],
  };
  if (stats.count > 0) {
    jsonLd.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: stats.average,
      reviewCount: stats.count,
      bestRating: 5,
      worstRating: 1,
    };
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* ---------------- Хиро ---------------- */}
      <section className="relative isolate overflow-hidden border-b border-border">
        {/* Фон декоративный, смысл дублирует текст рядом — alt пустой,
            как у логотипа в шапке */}
        <Image
          src="/hero/network-1600.webp"
          alt=""
          fill
          priority
          sizes="100vw"
          className="-z-10 object-cover"
        />

        {/* Скрим построен на токене --background, поэтому сам становится
            светлым в светлой теме и тёмным в тёмной. Два слоя: вертикальный
            сажает текст на плотный низ, горизонтальный держит левую часть,
            где он и находится, оставляя фото видимым справа. */}
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-gradient-to-t from-background via-background/70 to-background/30"
        />
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-gradient-to-r from-background via-background/55 to-transparent"
        />

        {/* Акцентное свечение, только в тёмной теме. Лежит поверх скрима, иначе
            он бы его погасил, и в правом углу — подальше от текста слева. */}
        <div
          aria-hidden
          className="hero-glow pointer-events-none absolute -top-32 -right-32 -z-10 hidden size-72 rounded-full bg-primary/10 blur-3xl sm:size-[30rem] dark:block"
        />

        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
          <p className="inline-flex rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-muted-foreground">
            {t('kicker')}
          </p>
          <h1 className="mt-6 max-w-4xl text-4xl font-extrabold tracking-tight text-balance sm:text-5xl lg:text-6xl">
            {t('h1')}
          </h1>
          <p className="mt-5 max-w-2xl text-base text-pretty text-muted-foreground sm:text-lg">{t('lead')}</p>

          <div className="mt-10 flex flex-col gap-3 sm:flex-row">
            <LinkButton href="/contacts#lead" size="lg">
              {t('ctaPrimary')}
              <ArrowRight className="size-4" aria-hidden />
            </LinkButton>
            <LinkButton href="/services" size="lg" variant="outline">
              {t('ctaSecondary')}
            </LinkButton>
          </div>

          {stats.count > 0 && (
            <div className="mt-8 flex items-center gap-2.5 text-sm">
              <Stars value={Math.round(stats.average)} />
              <span className="font-semibold">{stats.average}</span>
              <span className="text-muted-foreground">{tr('count', { count: stats.count })}</span>
            </div>
          )}
        </div>
      </section>

      {/* ---------------- Три обещания ---------------- */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="grid gap-5 sm:grid-cols-3">
          {[
            { icon: Search, title: t('trust.diagnosis'), text: t('trust.diagnosisText') },
            { icon: Wallet, title: t('trust.price'), text: t('trust.priceText') },
            { icon: BadgeCheck, title: t('trust.warranty'), text: t('trust.warrantyText') },
          ].map(({ icon: Icon, title, text }) => (
            <Card key={title} className={cn('gap-2 rounded-2xl p-6', CARD_HOVER)}>
              <IconBadge icon={Icon} />
              <h2 className="mt-2 text-lg font-semibold">{title}</h2>
              <p className="text-sm leading-relaxed text-muted-foreground">{text}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* ---------------- Направления ---------------- */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
        <h2 className="heading-section">{t('servicesTitle')}</h2>
        <p className="mt-3 text-base text-muted-foreground sm:text-lg">{t('servicesLead')}</p>

        <div className="mt-10 grid gap-5 sm:grid-cols-3">
          {byCategory.map(({ cat, items, cheapest }) => {
            const Icon = CAT_ICONS[cat];
            return (
              <Card key={cat} className={cn('gap-3 rounded-2xl p-6', CARD_HOVER)}>
                <IconBadge icon={Icon} />
                <h3 className="mt-2 text-lg font-semibold">{tc(cat)}</h3>
                <ul className="space-y-1 text-sm text-muted-foreground">
                  {items.slice(0, 4).map((s) => (
                    <li key={s.id}>{serviceTitle(s, l)}</li>
                  ))}
                </ul>
                {cheapest && (
                  <p className="mt-auto pt-2 text-sm">
                    <span className="text-muted-foreground">{ts('from')} </span>
                    <span className="font-semibold text-primary">
                      {cheapest.price} {ts('currency')}
                    </span>
                  </p>
                )}
              </Card>
            );
          })}
        </div>

        <LinkButton href="/services" variant="outline" className="mt-10">
          {t('servicesAll')}
          <ArrowRight className="size-4" aria-hidden />
        </LinkButton>
      </section>

      {/* ---------------- Как проходит работа ----------------
           Тот же контент, что и на /about: оба места читают
           ContentBlock через getProcessSteps(). */}
      <section className="border-y border-border bg-muted/30">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <h2 className="heading-section">{ta('h1')}</h2>
          <p className="mt-3 text-base text-muted-foreground sm:text-lg">{ta('lead')}</p>

          <ProcessSteps steps={steps} className="mt-12" />
        </div>
      </section>

      {/* ---------------- Последние работы ----------------
           Показываем, только если работы уже добавлены: пустая сетка
           на главной выглядела бы хуже, чем её отсутствие. */}
      {works.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="heading-section">{t('portfolioTitle')}</h2>
            <LinkButton href="/portfolio" variant="ghost" size="sm">
              {t('portfolioAll')}
              <ArrowRight className="size-4" aria-hidden />
            </LinkButton>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {works.map((w) => (
              <PortfolioCard key={w.id} item={w} locale={l} />
            ))}
          </div>
        </section>
      )}

      {/* ---------------- Отзывы ---------------- */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="heading-section">{t('reviewsTitle')}</h2>
          <LinkButton href="/reviews" variant="ghost" size="sm">
            {t('reviewsAll')}
            <ArrowRight className="size-4" aria-hidden />
          </LinkButton>
        </div>

        {reviews.length ? (
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {reviews.map((r) => (
              <ReviewCard key={r.id} review={r} locale={locale} photoAlt={tcommon('photoAlt')} />
            ))}
          </div>
        ) : (
          <p className="mt-10 rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            {t('reviewsEmpty')}
          </p>
        )}
      </section>

      {/* ---------------- Заявка ---------------- */}
      <section id="lead" className="scroll-mt-20 border-t border-border bg-muted/30">
        <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-24">
          <h2 className="heading-section">{t('leadTitle')}</h2>
          <p className="mt-3 text-base text-muted-foreground sm:text-lg">{t('leadLead')}</p>
          <div className="mt-10">
            <LeadForm services={options} />
          </div>
        </div>
      </section>
    </>
  );
}
