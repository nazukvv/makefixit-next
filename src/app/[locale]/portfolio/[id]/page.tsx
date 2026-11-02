import type { Metadata } from 'next';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { Badge } from '@/components/ui/badge';
import { LinkButton } from '@/components/ui/link-button';
import { prisma } from '@/lib/prisma';
import { portfolioDesc, portfolioTitle } from '@/lib/queries';
import { pageMetadata } from '@/lib/seo';
import type { Locale } from '@/lib/validation';
import { ArrowLeft, ExternalLink } from 'lucide-react';

// Страница читает базу, поэтому рендерится по запросу, а не на сборке.
// Причина в схеме деплоя: бандл собирается на машине разработчика, и любой
// пререндер зашил бы в HTML содержимое дев-базы, а не боевой. Побочный
// плюс — сборке вообще не нужен доступ к БД, она проходит где угодно.
export const dynamic = 'force-dynamic';



/** Скрытые работы недоступны и по прямой ссылке. */
const getItem = async (id: string) => {
  const item = await prisma.portfolioItem.findUnique({ where: { id } });
  return item?.isVisible ? item : null;
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}): Promise<Metadata> {
  const { locale, id } = await params;
  const item = await getItem(id);
  if (!item) {
    const t = await getTranslations({ locale, namespace: 'portfolio' });
    return { title: t('notFound') };
  }

  const l = locale as Locale;

  return pageMetadata({
    locale,
    path: `/portfolio/${item.id}`,
    title: portfolioTitle(item, l),
    description: portfolioDesc(item, l).slice(0, 180),
    images: item.photoUrls[0] ? [item.photoUrls[0]] : undefined,
  });
}

export default async function PortfolioItemPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const l = locale as Locale;

  const item = await getItem(id);
  if (!item) notFound();

  const t = await getTranslations('portfolio');
  const tc = await getTranslations('categories');

  const title = portfolioTitle(item, l);
  const desc = portfolioDesc(item, l);

  return (
    <article className="mx-auto max-w-4xl px-4 py-14 sm:px-6 sm:py-20">
      {/* flex, а не inline-flex: иначе бейдж ниже встаёт с ссылкой в одну строку */}
      <Link
        href="/portfolio"
        className="flex w-fit items-center gap-1.5 rounded-sm text-sm text-muted-foreground transition-colors duration-200 hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <ArrowLeft className="size-4" aria-hidden />
        {t('back')}
      </Link>

      <Badge variant="secondary" className="mt-6">
        {tc(item.category)}
      </Badge>

      <h1 className="heading-page mt-4">{title}</h1>

      {item.liveUrl && (
        <LinkButton
          href={item.liveUrl as never}
          size="lg"
          className="mt-6"
          target="_blank"
          rel="noopener"
        >
          {t('liveSite')}
          <ExternalLink className="size-4" aria-hidden />
        </LinkButton>
      )}

      <p className="mt-8 leading-relaxed whitespace-pre-wrap">{desc}</p>

      {item.photoUrls.length > 0 && (
        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          {item.photoUrls.map((url, i) => (
            <Image
              key={url}
              src={url}
              alt={`${title} — ${i + 1}`}
              width={900}
              height={675}
              className="w-full rounded-2xl border border-border object-cover"
              unoptimized
            />
          ))}
        </div>
      )}
    </article>
  );
}
