import Image from 'next/image';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { Badge } from '@/components/ui/badge';
import { portfolioDesc, portfolioTitle, type PortfolioItem } from '@/lib/queries';
import { CARD_HOVER, cn } from '@/lib/utils';
import type { Locale } from '@/lib/validation';
import { ExternalLink, ImageOff } from 'lucide-react';

/** Карточка работы в сетке. Обложка — первое фото. */
export async function PortfolioCard({ item, locale }: { item: PortfolioItem; locale: Locale }) {
  const t = await getTranslations('portfolio');
  const tc = await getTranslations('categories');

  const title = portfolioTitle(item, locale);
  const desc = portfolioDesc(item, locale);
  const cover = item.photoUrls[0];

  return (
    <article className={cn('group flex flex-col overflow-hidden rounded-2xl bg-card ring-1 ring-foreground/10', CARD_HOVER)}>
      <Link href={`/portfolio/${item.id}`} className="block">
        <div className="relative aspect-[4/3] overflow-hidden bg-muted">
          {cover ? (
            <Image
              src={cover}
              alt={title}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              unoptimized
            />
          ) : (
            <span className="grid h-full place-items-center text-muted-foreground">
              <ImageOff className="size-8" aria-hidden />
            </span>
          )}
          <Badge className="absolute top-3 left-3" variant="secondary">
            {tc(item.category)}
          </Badge>
        </div>
      </Link>

      <div className="flex flex-1 flex-col gap-2 p-6">
        <h3 className="text-lg font-semibold text-balance">
          <Link
            href={`/portfolio/${item.id}`}
            className="rounded-sm outline-none after:absolute focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            {title}
          </Link>
        </h3>
        <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">{desc}</p>

        <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 pt-2 text-sm">
          <Link
            href={`/portfolio/${item.id}`}
            className="font-medium text-primary transition-colors duration-200 hover:underline"
          >
            {t('open')}
          </Link>

          {item.liveUrl && (
            <a
              href={item.liveUrl}
              target="_blank"
              rel="noopener"
              className="inline-flex items-center gap-1.5 text-muted-foreground transition-colors duration-200 hover:text-primary"
            >
              {t('liveSite')}
              <ExternalLink className="size-3.5" aria-hidden />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
